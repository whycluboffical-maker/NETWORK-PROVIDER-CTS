import { IsInt, IsNotEmpty, Min } from 'class-validator';

export class CoverageDto {
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  totalMembers: number;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  coveredMembers: number;
}