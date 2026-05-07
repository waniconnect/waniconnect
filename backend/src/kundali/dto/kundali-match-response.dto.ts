export type KundaliPersonSummaryDto = {
  profileId: string;
  firstName: string;
  dateOfBirth: string;
  timeOfBirth: string;
  placeOfBirth: string;
};

export type GunaMilanRowDto = {
  id: number;
  guna: string;
  girl: string;
  boy: string;
  obtainedPoint: number;
  maximumPoint: number;
  areaOfLife: string;
};

export type MangalDoshaDto = {
  hasMangalDosha: boolean;
  hasException: boolean;
  mangalDoshaType: 'NONE' | 'ANSHIK' | 'PURNA';
  description: string;
  housesTriggered: number[];
};

export type KundaliMatchResponseDto = {
  boy: KundaliPersonSummaryDto;
  girl: KundaliPersonSummaryDto;
  gunaMilanRows: GunaMilanRowDto[];
  total: {
    obtained: number;
    maximum: number;
  };
  mangalDosha: {
    boy: MangalDoshaDto | null;
    girl: MangalDoshaDto | null;
  };
  metadata: {
    computedAt: Date;
    fromCache: boolean;
    ruleVersion: string;
    scorePercent?: number;
    inputSources?: {
      boy: {
        nakshatra: 'PROFILE' | 'DERIVED';
        rashi: 'PROFILE' | 'DERIVED';
      };
      girl: {
        nakshatra: 'PROFILE' | 'DERIVED';
        rashi: 'PROFILE' | 'DERIVED';
      };
    };
  };
};
