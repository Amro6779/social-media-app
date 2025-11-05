import bcrypt from 'bcryptjs';


export const generateHash = async ({plainText = '' , saltRounds= process.env.SALT || '12'}:{plainText:string | undefined , saltRounds?:string}):Promise<string>=>{
  return await bcrypt.hash(plainText , parseInt(saltRounds));
}

export const compareHash = async ({plainText = '' , hashValue = ''}:{plainText:string | undefined , hashValue:string}):Promise<boolean>=>{
  return await bcrypt.compare(plainText , hashValue)
}