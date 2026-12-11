// Battery
// Faddy Michel <faddymichel@gmail.com> (https://github.com/faddymichel)
// License: The Unlicense

import { readdirSync, readFileSync } from 'node:fs';

// every power supply the kernel knows about is listed in this folder, one subfolder each,
// and a battery is the one whose name starts with `BAT`

const supplies = '/sys/class/power_supply';

// every file read here holds a single value followed by a newline

const read = path => readFileSync ( path, 'utf8' ) .trim ();

// a battery that reports no capacity still reports the pair of counters it is computed from,
// in energy units on some machines and in charge units on others

const ratios = [ [ 'energy_now', 'energy_full' ], [ 'charge_now', 'charge_full' ] ];

// `batteryLife` answers the charge left as a whole percentage, or null when nothing can be read

export const batteryLife = () => {

let battery;

// the folder is missing altogether on a machine with no power supply class

try { battery = readdirSync ( supplies ) .find ( name => /^BAT/i .test ( name ) ) }

catch { return null };

if ( ! battery )
return null;

const folder = `${ supplies }/${ battery }`;

// `capacity` is the percentage the kernel already computed, so it is tried first

try {

const capacity = Number ( read ( `${ folder }/capacity` ) );

if ( Number .isFinite ( capacity ) )
return capacity;

}

catch {};

// no capacity file, or an unreadable one: the percentage is computed from the counters instead

for ( const [ now, full ] of ratios )

try {

const level = Number ( read ( `${ folder }/${ now }` ) ) / Number ( read ( `${ folder }/${ full }` ) ) * 100;

if ( Number .isFinite ( level ) )
return Math .round ( level );

}

catch {};

// nothing readable was found, so the caller is told there is no reading rather than given a wrong one

return null;

};

// `printBatteryLife` reports the reading on the console and answers it,
// so a caller can both see it and keep using it

export const printBatteryLife = () => {

const level = batteryLife ();

console .log ( level === null ? 'no battery found' : `${ level }%` );

return level;

};

export default printBatteryLife;
