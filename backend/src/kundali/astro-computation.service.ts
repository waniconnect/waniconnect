import { BadRequestException, Injectable } from '@nestjs/common';
import { DateTime } from 'luxon';
import tzLookup from 'tz-lookup';
import { NAKSHATRAS, RASHIS } from './rules/ashtakoot-rules';
import { loadSwissEph, type SwissEphInstance } from './swisseph-loader';

type BirthInput = {
  profileId: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  birthLatitude?: number | null;
  birthLongitude?: number | null;
  birthTimezone?: string | null;
};

type DerivedAstro = {
  nakshatra: string;
  rashi: string;
  moonSiderealLongitude: number;
  marsHouseFromLagna: number | null;
};

@Injectable()
export class AstroComputationService {
  private readonly geocodeCache = new Map<string, { latitude: number; longitude: number }>();
  private swe: SwissEphInstance | null = null;
  private sweInitPromise: Promise<SwissEphInstance> | null = null;

  async deriveCoreAstro(input: BirthInput): Promise<DerivedAstro> {
    const geo = await this.resolveGeo(input);
    const birthDateUtc = this.toUtcDate(input.birthDate, input.birthTime, geo.timezone);
    const swe = await this.getSwissEph();
    const julianDay = this.toJulianDay(swe, birthDateUtc);
    const siderealFlags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;

    const moon = swe.calc_ut(julianDay, swe.SE_MOON, siderealFlags);
    const mars = swe.calc_ut(julianDay, swe.SE_MARS, siderealFlags);
    const houseData = (swe as unknown as {
      houses_ex: (
        jd: number,
        flags: number,
        lat: number,
        lon: number,
        system: string,
      ) => { cusps: Float64Array; ascmc: Float64Array };
    }).houses_ex(julianDay, swe.SEFLG_SIDEREAL, geo.latitude, geo.longitude, 'W');

    const moonSiderealLongitude = this.normalizeDegrees(moon[0]);
    const marsSiderealLongitude = this.normalizeDegrees(mars[0]);
    const ascSidereal = this.normalizeDegrees(houseData.ascmc[0] ?? 0);

    const rashi = RASHIS[Math.floor(moonSiderealLongitude / 30)] ?? RASHIS[0];
    const nakshatraIndex = Math.floor(moonSiderealLongitude / (360 / 27));
    const nakshatra = NAKSHATRAS[nakshatraIndex] ?? NAKSHATRAS[0];

    return {
      nakshatra,
      rashi,
      moonSiderealLongitude,
      marsHouseFromLagna: this.wholeSignHouse(ascSidereal, marsSiderealLongitude),
    };
  }

  private async getSwissEph(): Promise<SwissEphInstance> {
    if (this.swe) {
      return this.swe;
    }

    if (!this.sweInitPromise) {
      this.sweInitPromise = (async () => {
        const instance = await loadSwissEph();
        this.swe = instance;
        return instance;
      })();
    }

    return this.sweInitPromise;
  }

  private async resolveGeo(input: BirthInput): Promise<{ latitude: number; longitude: number; timezone: string }> {
    let latitude = input.birthLatitude ?? null;
    let longitude = input.birthLongitude ?? null;

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      const geo = await this.geocodePlace(input.birthPlace);
      latitude = geo.latitude;
      longitude = geo.longitude;
    }

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new BadRequestException(
        `Profile ${input.profileId} has invalid birth location. Please enter a recognizable birth place.`,
      );
    }

    const lat = Number(latitude);
    const lon = Number(longitude);
    const timezone = this.resolveTimezone(lat, lon, input.birthTimezone ?? null);
    return { latitude: lat, longitude: lon, timezone };
  }

  private resolveTimezone(latitude: number, longitude: number, maybeTimezone: string | null): string {
    if (maybeTimezone) {
      const normalized = maybeTimezone.trim();
      const dt = DateTime.now().setZone(normalized);
      if (dt.isValid) {
        return normalized;
      }
    }

    try {
      return tzLookup(latitude, longitude);
    } catch {
      return 'Asia/Kolkata';
    }
  }

  private async geocodePlace(place: string): Promise<{ latitude: number; longitude: number }> {
    const key = place.trim().toLowerCase();
    const cached = this.geocodeCache.get(key);
    if (cached) {
      return cached;
    }

    if (!key) {
      throw new BadRequestException('Birth place is required for kundali computation.');
    }

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
      place,
    )}`;

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'wani-connect-kundali/1.0',
      },
    });

    if (!response.ok) {
      throw new BadRequestException('Unable to resolve birth place coordinates right now. Please try again.');
    }

    const data = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    if (!Array.isArray(data) || data.length === 0) {
      throw new BadRequestException(
        `Birth place "${place}" could not be located. Please provide a more specific place name.`,
      );
    }

    const latitude = Number(data[0].lat);
    const longitude = Number(data[0].lon);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new BadRequestException(
        `Birth place "${place}" returned invalid coordinates. Please update birth place details.`,
      );
    }

    const resolved = { latitude, longitude };
    this.geocodeCache.set(key, resolved);
    return resolved;
  }

  private toUtcDate(birthDate: string, birthTime: string, timezone: string): Date {
    const dateParts = this.parseDateParts(birthDate);
    const timeParts = this.parseTimeParts(birthTime);

    const dt = DateTime.fromObject(
      {
        year: dateParts.year,
        month: dateParts.month,
        day: dateParts.day,
        hour: timeParts.hour,
        minute: timeParts.minute,
        second: 0,
        millisecond: 0,
      },
      { zone: timezone },
    );

    if (!dt.isValid) {
      throw new BadRequestException(`Invalid birth date/time input: ${birthDate} ${birthTime}`);
    }

    return dt.toUTC().toJSDate();
  }

  private toJulianDay(swe: SwissEphInstance, date: Date): number {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    const hour = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
    return swe.julday(year, month, day, hour);
  }

  private parseDateParts(value: string): { year: number; month: number; day: number } {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!match) {
      throw new BadRequestException(`Invalid birth date format: ${value}`);
    }

    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }

  private parseTimeParts(value: string): { hour: number; minute: number } {
    const trimmed = value.trim();

    const ampm = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(trimmed);
    if (ampm) {
      let hour = Number(ampm[1]);
      const minute = Number(ampm[2]);
      const meridian = ampm[3].toUpperCase();

      if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
        throw new BadRequestException(`Invalid birth time format: ${value}`);
      }

      if (meridian === 'AM') {
        hour = hour === 12 ? 0 : hour;
      } else {
        hour = hour === 12 ? 12 : hour + 12;
      }

      return { hour, minute };
    }

    const twentyFourHour = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
    if (twentyFourHour) {
      const hour = Number(twentyFourHour[1]);
      const minute = Number(twentyFourHour[2]);

      if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
        throw new BadRequestException(`Invalid birth time format: ${value}`);
      }

      return { hour, minute };
    }

    throw new BadRequestException(`Invalid birth time format: ${value}`);
  }

  private wholeSignHouse(ascendantLongitude: number, planetLongitude: number): number {
    const ascSign = Math.floor(ascendantLongitude / 30);
    const planetSign = Math.floor(planetLongitude / 30);
    return ((planetSign - ascSign + 12) % 12) + 1;
  }

  private normalizeDegrees(value: number): number {
    const mod = value % 360;
    return mod >= 0 ? mod : mod + 360;
  }
}
