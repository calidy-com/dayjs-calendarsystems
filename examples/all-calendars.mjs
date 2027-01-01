/** Writes a date in every calendar: node examples/all-calendars.mjs 2027-01-01 */
import { convertToAll } from './playground/convert.mjs';

const [, , iso = new Date().toISOString().slice(0, 10)] = process.argv;

convertToAll(iso).forEach(({ name, text, fields }) => {
  console.log(`${name.padEnd(22)}${fields.padEnd(14)}${text}`);
});
