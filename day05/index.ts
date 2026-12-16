import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const getParsedData = async (file = 'data.txt'): Promise<string[]> => {
  const data = await fs.readFile(path.resolve(__dirname, file), 'utf8');
  return data.split(/\r?\n/);
};

export const day05PartOne = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

export const day05PartTwo = async () => {
  const lines = await getParsedData();
  console.log(lines);
  return 0;
};

const day05 = async () => {
  await day05PartOne();
  // await day05PartTwo();
};

export default day05;
