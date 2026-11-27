import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export async function hashPassword(password:string):Promise<string>{
 const salt=randomBytes(16).toString('hex');
 return salt+':'+((await derive(password,salt,64)) as Buffer).toString('hex');
}
export async function verifyPassword(password:string,stored:string):Promise<boolean>{
 const [salt,hash]=stored.split(':');
 if(!salt||!/^[a-f0-9]{128}$/i.test(hash??''))return false;
 const actual=await derive(password,salt,64) as Buffer,saved=Buffer.from(hash,'hex');
 return timingSafeEqual(actual,saved);
}
