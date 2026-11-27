import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class AdministrationCommandDto {
 @IsUUID() operationId!:string;
 @IsIn(['create_user','update_user','reset_password','change_password','save_settings']) action!:string;
 @IsOptional() @IsUUID() userId?:string;
 @IsOptional() @IsInt() @Min(0) @Max(2147483646) expectedVersion?:number;
 @IsOptional() @IsString() @Matches(/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,59}$/) username?:string;
 @IsOptional() @IsString() @MaxLength(160) @Matches(/\S/) displayName?:string;
 @IsOptional() @IsBoolean() active?:boolean;
 @IsOptional() @IsArray() @ArrayMaxSize(6) @ArrayUnique() @IsString({each:true}) roles?:string[];
 @IsOptional() @IsString() @MinLength(12) @MaxLength(128) @Matches(/\S/) password?:string;
 @IsOptional() @IsString() @MaxLength(1024) currentPassword?:string;
 @IsOptional() @IsString() @Matches(/\S/) @MaxLength(160) factoryName?:string;
 @IsOptional() @IsString() @MaxLength(60) phone?:string;
 @IsOptional() @IsString() @MaxLength(500) address?:string;
 @IsString() @Matches(/\S/) @MaxLength(500) reason!:string;
}
