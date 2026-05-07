import { Injectable } from '@nestjs/common';
import {
  GunaRow,
  KUNDALI_RULE_VERSION,
  NAKSHATRAS,
  RASHIS,
  deriveGana,
  deriveNadi,
  deriveVarna,
  deriveVasya,
  deriveYoni,
  scoreBhakoot,
  scoreGana,
  scoreGrahaMaitri,
  scoreNadi,
  scoreTara,
  scoreVarna,
  scoreVasya,
  scoreYoni,
  rashiLord,
} from './rules/ashtakoot-rules';
import {
  MangalResult,
  applyPairMangalException,
  computeMangalFromHouse,
  parseManglik,
} from './rules/mangal-rules';
import { AstroComputationService } from './astro-computation.service';

export type KundaliPersonInput = {
  profileId: string;
  fullName: string;
  firstName: string;
  birthDate: string;
  dobIso: string;
  birthTime: string;
  birthPlace: string;
  birthLatitude?: number | null;
  birthLongitude?: number | null;
  birthTimezone?: string | null;
  gender: 'MALE' | 'FEMALE';
  nakshatra?: string | null;
  rashi?: string | null;
  manglik?: string | null;
};

export type KundaliComputedPerson = {
  profileId: string;
  fullName: string;
  firstName: string;
  dobIso: string;
  birthTime: string;
  birthPlace: string;
  gender: 'MALE' | 'FEMALE';
  nakshatra: string;
  rashi: string;
  varna: string;
  vasya: string;
  tara: string;
  yoni: string;
  grahaMaitri: string;
  gana: string;
  bhakoot: string;
  nadi: string;
  marsHouseFromLagna: number | null;
};

export type KundaliMatchResult = {
  rows: GunaRow[];
  totalObtained: number;
  totalMaximum: number;
  boyMangal: MangalResult;
  girlMangal: MangalResult;
  boyComputed: KundaliComputedPerson;
  girlComputed: KundaliComputedPerson;
  metadata: {
    ruleVersion: string;
    scorePercent: number;
    inputSources: {
      boy: {
        nakshatra: 'DERIVED';
        rashi: 'DERIVED';
      };
      girl: {
        nakshatra: 'DERIVED';
        rashi: 'DERIVED';
      };
    };
  };
};

@Injectable()
export class KundaliEngineService {
  constructor(private readonly astroComputation: AstroComputationService) {}

  async computeMatch(boy: KundaliPersonInput, girl: KundaliPersonInput): Promise<KundaliMatchResult> {
    const boyComputed = await this.computePerson(boy);
    const girlComputed = await this.computePerson(girl);

    const rows: GunaRow[] = [
      {
        id: 1,
        guna: 'Varna Koot',
        girl: girlComputed.varna,
        boy: boyComputed.varna,
        obtainedPoint: scoreVarna(girlComputed.varna, boyComputed.varna),
        maximumPoint: 1,
        areaOfLife: 'Aptitude',
      },
      {
        id: 2,
        guna: 'Vasya Koot',
        girl: girlComputed.vasya,
        boy: boyComputed.vasya,
        obtainedPoint: scoreVasya(girlComputed.vasya, boyComputed.vasya),
        maximumPoint: 2,
        areaOfLife: 'Amenability',
      },
      {
        id: 3,
        guna: 'Tara Koot',
        girl: girlComputed.tara,
        boy: boyComputed.tara,
        obtainedPoint: scoreTara(
          NAKSHATRAS.indexOf(girlComputed.nakshatra as (typeof NAKSHATRAS)[number]),
          NAKSHATRAS.indexOf(boyComputed.nakshatra as (typeof NAKSHATRAS)[number]),
        ),
        maximumPoint: 3,
        areaOfLife: 'Compassion',
      },
      {
        id: 4,
        guna: 'Yoni Koot',
        girl: girlComputed.yoni,
        boy: boyComputed.yoni,
        obtainedPoint: scoreYoni(girlComputed.yoni, boyComputed.yoni),
        maximumPoint: 4,
        areaOfLife: 'Chemistry',
      },
      {
        id: 5,
        guna: 'Graha Maitri',
        girl: girlComputed.grahaMaitri,
        boy: boyComputed.grahaMaitri,
        obtainedPoint: scoreGrahaMaitri(girlComputed.rashi, boyComputed.rashi),
        maximumPoint: 5,
        areaOfLife: 'Affection',
      },
      {
        id: 6,
        guna: 'Gana Koot',
        girl: girlComputed.gana,
        boy: boyComputed.gana,
        obtainedPoint: scoreGana(girlComputed.gana, boyComputed.gana),
        maximumPoint: 6,
        areaOfLife: 'Temperament',
      },
      {
        id: 7,
        guna: 'Bhakoot Koot',
        girl: girlComputed.bhakoot,
        boy: boyComputed.bhakoot,
        obtainedPoint: scoreBhakoot(
          RASHIS.indexOf(girlComputed.rashi as (typeof RASHIS)[number]),
          RASHIS.indexOf(boyComputed.rashi as (typeof RASHIS)[number]),
        ),
        maximumPoint: 7,
        areaOfLife: 'Love',
      },
      {
        id: 8,
        guna: 'Nadi Koot',
        girl: girlComputed.nadi,
        boy: boyComputed.nadi,
        obtainedPoint: scoreNadi(girlComputed.nadi, boyComputed.nadi),
        maximumPoint: 8,
        areaOfLife: 'Progeny',
      },
    ];

    const totalObtained = Number(rows.reduce((sum, row) => sum + row.obtainedPoint, 0).toFixed(2));
    const totalMaximum = 36;
    const scorePercent = Number(((totalObtained / totalMaximum) * 100).toFixed(2));

    const boyMangalBase = computeMangalFromHouse(boyComputed.marsHouseFromLagna, parseManglik(boy.manglik));
    const girlMangalBase = computeMangalFromHouse(girlComputed.marsHouseFromLagna, parseManglik(girl.manglik));
    const { boy: boyMangal, girl: girlMangal } = applyPairMangalException(boyMangalBase, girlMangalBase);

    return {
      rows,
      totalObtained,
      totalMaximum,
      boyMangal,
      girlMangal,
      boyComputed,
      girlComputed,
      metadata: {
        ruleVersion: KUNDALI_RULE_VERSION,
        scorePercent,
        inputSources: {
          boy: {
            nakshatra: 'DERIVED',
            rashi: 'DERIVED',
          },
          girl: {
            nakshatra: 'DERIVED',
            rashi: 'DERIVED',
          },
        },
      },
    };
  }

  private async computePerson(person: KundaliPersonInput): Promise<KundaliComputedPerson> {
    const derived = await this.astroComputation.deriveCoreAstro({
      profileId: person.profileId,
      birthDate: person.birthDate,
      birthTime: person.birthTime,
      birthPlace: person.birthPlace,
      birthLatitude: person.birthLatitude,
      birthLongitude: person.birthLongitude,
      birthTimezone: person.birthTimezone,
    });

    const nakshatra = derived.nakshatra;
    const nakshatraIndex = NAKSHATRAS.indexOf(nakshatra as (typeof NAKSHATRAS)[number]);

    const rashi = derived.rashi;

    const gana = deriveGana(nakshatraIndex);
    const nadi = deriveNadi(nakshatraIndex);
    const yoni = deriveYoni(nakshatraIndex);
    const varna = deriveVarna(rashi);
    const vasya = deriveVasya(rashi);

    return {
      profileId: person.profileId,
      fullName: person.fullName,
      firstName: person.firstName,
      dobIso: person.dobIso,
      birthTime: person.birthTime,
      birthPlace: person.birthPlace,
      gender: person.gender,
      nakshatra,
      rashi,
      varna,
      vasya,
      tara: nakshatra,
      yoni,
      grahaMaitri: rashiLord(rashi),
      gana,
      bhakoot: rashi,
      nadi,
      marsHouseFromLagna: derived.marsHouseFromLagna,
    };
  }
}
