import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const getParsedData = async (file = 'data.txt'): Promise<string[]> => {
  const data = await fs.readFile(path.resolve(__dirname, file), 'utf8');
  return data.split(/\r?\n/);
};

export const day06PartOne = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

export const day06PartTwo = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

const day06 = async () => {
  await day06PartOne();
  // await day06PartTwo();
};

export default day06;
