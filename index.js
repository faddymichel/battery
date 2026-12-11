import { readdirSync, readFileSync } from 'node:fs';

const supplies = '/sys/class/power_supply';

const read = path => readFileSync ( path, 'utf8' ) .trim ();

const ratios = [ [ 'energy_now', 'energy_full' ], [ 'charge_now', 'charge_full' ] ];

export const batteryLife = () => {

  let battery;

  try { battery = readdirSync ( supplies ) .find ( name => /^BAT/i .test ( name ) ); }
  catch { return null; }

  if ( ! battery ) return null;

  const folder = `${ supplies }/${ battery }`;

  try {

    const capacity = Number ( read ( `${ folder }/capacity` ) );

    if ( Number .isFinite ( capacity ) ) return capacity;

  }
  catch {}

  for ( const [ now, full ] of ratios )

    try {

      const level = Number ( read ( `${ folder }/${ now }` ) ) / Number ( read ( `${ folder }/${ full }` ) ) * 100;

      if ( Number .isFinite ( level ) ) return Math .round ( level );

    }
    catch {}

  return null;

};

export const printBatteryLife = () => {

  const level = batteryLife ();

  console .log ( level === null ? 'no battery found' : `${ level }%` );

  return level;

};

export default printBatteryLife;
