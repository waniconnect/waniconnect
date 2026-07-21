import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SiblingItemDto {
  @IsOptional() @IsIn(['BROTHER', 'SISTER']) type?: 'BROTHER' | 'SISTER';
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() occupation?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() education?: string;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsBoolean() isDeceased?: boolean;
  @IsOptional() @IsBoolean() isMarried?: boolean;
  @IsOptional() @IsString() spouseTitle?: string;
  @IsOptional() @IsString() spouseName?: string;
  @IsOptional() @IsString() spouseOccupation?: string;
  @IsOptional() @IsString() spouseCity?: string;
  @IsOptional() @IsString() spouseEducation?: string;
  @IsOptional() @IsString() spouseMobile?: string;
  @IsOptional() @IsBoolean() spouseIsDeceased?: boolean;
  @IsOptional() @IsString() filTitle?: string;
  @IsOptional() @IsString() filName?: string;
  @IsOptional() @IsString() filOccupation?: string;
  @IsOptional() @IsString() filCity?: string;
  @IsOptional() @IsString() filMobile?: string;
  @IsOptional() @IsBoolean() filIsDeceased?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class RelativeItemDto {
  @IsOptional() @IsIn(['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM']) category?: string;
  @IsOptional() @IsString() customRelation?: string;
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() occupation?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() mobile?: string;
  @IsOptional() @IsBoolean() isDeceased?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class AddressItemDto {
  @IsOptional() @IsString() label?: string;
  @IsOptional() @IsString() line1?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() pincode?: string;
  @IsOptional() @IsInt() sortOrder?: number;
}

// Step 5 — Family Background
export class Step5Dto {
  @IsOptional() @IsString() familyType?: string;

  @IsOptional() @IsString() fatherTitle?: string;
  @IsOptional() @IsString() fatherName?: string;
  @IsOptional() @IsString() fatherOccupation?: string;
  @IsOptional() @IsString() fatherMobile?: string;
  @IsOptional() @IsString() fatherCity?: string;
  @IsOptional() @IsBoolean() fatherIsDeceased?: boolean;

  @IsOptional() @IsString() motherTitle?: string;
  @IsOptional() @IsString() motherName?: string;
  @IsOptional() @IsString() motherOccupation?: string;
  @IsOptional() @IsString() motherMobile?: string;
  @IsOptional() @IsString() motherCity?: string;
  @IsOptional() @IsBoolean() motherIsDeceased?: boolean;

  @IsOptional() @IsString() paternalGrandTitle?: string;
  @IsOptional() @IsString() paternalGrandName?: string;
  @IsOptional() @IsString() paternalGrandOccupation?: string;
  @IsOptional() @IsString() paternalGrandMobile?: string;
  @IsOptional() @IsString() paternalGrandCity?: string;
  @IsOptional() @IsBoolean() paternalGrandIsDeceased?: boolean;

  @IsOptional() @IsString() paternalGrandmotherTitle?: string;
  @IsOptional() @IsString() paternalGrandmotherName?: string;
  @IsOptional() @IsString() paternalGrandmotherOccupation?: string;
  @IsOptional() @IsString() paternalGrandmotherMobile?: string;
  @IsOptional() @IsString() paternalGrandmotherCity?: string;
  @IsOptional() @IsBoolean() paternalGrandmotherIsDeceased?: boolean;

  @IsOptional() @IsString() maternalGrandTitle?: string;
  @IsOptional() @IsString() maternalGrandName?: string;
  @IsOptional() @IsString() maternalGrandOccupation?: string;
  @IsOptional() @IsString() maternalGrandMobile?: string;
  @IsOptional() @IsString() maternalGrandCity?: string;
  @IsOptional() @IsBoolean() maternalGrandIsDeceased?: boolean;

  @IsOptional() @IsString() maternalGrandmotherTitle?: string;
  @IsOptional() @IsString() maternalGrandmotherName?: string;
  @IsOptional() @IsString() maternalGrandmotherOccupation?: string;
  @IsOptional() @IsString() maternalGrandmotherMobile?: string;
  @IsOptional() @IsString() maternalGrandmotherCity?: string;
  @IsOptional() @IsBoolean() maternalGrandmotherIsDeceased?: boolean;

  // Nested repeatable sections (replace-all strategy)
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SiblingItemDto)
  siblings?: SiblingItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RelativeItemDto)
  relatives?: RelativeItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => AddressItemDto)
  addresses?: AddressItemDto[];
}
