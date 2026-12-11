#!/usr/bin/env node

// Battery
// Faddy Michel <faddymichel@gmail.com> (https://github.com/faddymichel)
// License: The Unlicense

// this file is the command line face of the module:
// it prints the reading and answers the shell with a failing status when there is none,
// so scripts can tell a missing battery from a real reading

import printBatteryLife from './index.js';

if ( printBatteryLife () === null )
process .exitCode = 1;
