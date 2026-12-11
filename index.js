// Battery
// Faddy Michel <faddymichel@gmail.com> (https://github.com/faddymichel)
// License: The Unlicense

import { readdirSync, readFileSync } from 'node:fs';

// every power supply the kernel knows about is listed in this folder, one subfolder each,
// and a battery is the one whose name starts with `BAT`

const supplies = '/sys/class/power_supply';

// every file read here holds a single value followed by a newline

const read = path => readFileSync ( path, 'utf8' ) .trim ();

// every reading below is optional, as machines differ in what they expose,
// so `text` and `number` answer null instead of throwing on a missing or nonsense file

const text = path => {

try { return read ( path ) || null }

catch { return null };

};

const number = path => {

const value = text ( path );

if ( value === null )
return null;

const amount = Number ( value );

return Number .isFinite ( amount ) ? amount : null;

};

// a battery that reports no capacity still reports the pair of counters it is computed from,
// in energy units on some machines and in charge units on others,
// each pair coming with the rate at which it is being spent or filled

const counters = [

{ now: 'energy_now', full: 'energy_full', rate: 'power_now' },
{ now: 'charge_now', full: 'charge_full', rate: 'current_now' }

];

// the folder is missing altogether on a machine with no power supply class

const batteryFolder = () => {

let battery;

try { battery = readdirSync ( supplies ) .find ( name => /^BAT/i .test ( name ) ) }

catch { return null };

return battery ? `${ supplies }/${ battery }` : null;

};

// `capacity` is the percentage the kernel already computed, so it is tried first,
// and the counters are only read when it is missing or unreadable

const levelOf = folder => {

const capacity = number ( `${ folder }/capacity` );

if ( capacity !== null )
return Math .round ( capacity );

for ( const { now, full } of counters ) {

const left = number ( `${ folder }/${ now }` );
const whole = number ( `${ folder }/${ full }` );

if ( left !== null && whole )
return Math .round ( left / whole * 100 );

};

return null;

};

// some kernels keep the countdown themselves and report it in seconds,
// the others leave it to be computed from how much is left and how fast it moves,
// which only makes sense while the battery is charging or discharging

const minutesOf = ( folder, status ) => {

if ( status !== 'Charging' && status !== 'Discharging' )
return null;

const charging = status === 'Charging';

const seconds = number ( `${ folder }/${ charging ? 'time_to_full_now' : 'time_to_empty_now' }` );

if ( seconds )
return Math .round ( seconds / 60 );

for ( const { now, full, rate } of counters ) {

const speed = number ( `${ folder }/${ rate }` );
const left = number ( `${ folder }/${ now }` );

if ( ! speed || left === null )
continue;

if ( ! charging )
return Math .round ( left / speed * 60 );

const whole = number ( `${ folder }/${ full }` );

if ( whole === null )
continue;

return Math .round ( ( whole - left ) / speed * 60 );

};

// nothing readable was found, so the caller is told there is no estimate rather than given a wrong one

return null;

};

// `clock` spells a count of minutes out as hours and minutes

const clock = minutes => `${ Math .floor ( minutes / 60 ) }h ${ String ( minutes % 60 ) .padStart ( 2, '0' ) }m`;

// `batteryReading` answers the charge left as a whole percentage,
// the state the battery is in and the minutes it has left, or null when nothing can be read

export const batteryReading = () => {

const folder = batteryFolder ();

if ( folder === null )
return null;

const level = levelOf ( folder );

if ( level === null )
return null;

const status = text ( `${ folder }/status` );

return { level, status, minutes: minutesOf ( folder, status ) };

};

// `batteryLife` answers the charge left as a whole percentage, or null when nothing can be read

export const batteryLife = () => batteryReading () ?.level ?? null;

// `printBatteryLife` reports the reading on the console and answers it,
// so a caller can both see it and keep using it,
// each part of the reading standing on a line of its own

export const printBatteryLife = () => {

const reading = batteryReading ();

if ( reading === null ) {

console .log ( 'no battery found' );

return null;

};

const { level, status, minutes } = reading;

const parts = [ `${ level }%` ];

if ( status )
parts .push ( status .toLowerCase () );

if ( minutes !== null )
parts .push ( `${ clock ( minutes ) } ${ status === 'Charging' ? 'until full' : 'left' }` );

console .log ( parts .join ( '\n' ) );

return reading;

};

export default printBatteryLife;
