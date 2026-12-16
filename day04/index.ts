import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const getParsedData = async (file = 'data.txt'): Promise<string[]> => {
  const data = await fs.readFile(path.resolve(__dirname, file), 'utf8');
  return data.split(/\r?\n/);
};

export const day04PartOne = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

export const day04PartTwo = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

const day04 = async () => {
  await day04PartOne();
  // await day04PartTwo();
};

export default day04;
