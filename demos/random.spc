// Random Number Generator
// Written by Claude, made to work by Jove Malcolm
// Generates random numbers in location 322 from 0 to 1
// Seed at 313

//"Lehmer-style multiplicative congruential generator"
//Interim Value P = Seed * Multiplier (171)
//Interim Value T = P - Modulus (30269); if T < 0, P is reduced looping and subtracting Modulus constant; Normally this is T = P mod 30269
//Set P to equal T
//X = P  (new seed value)
//Random Number = New Seed / Modulus

//Repeat for next number with new Seed value generated. Series of numbers is deterministic for a given initial Seed value. 



%IP 0301
300 PRINT 0 0322 0322 0000 - -

301 MPY   0 0310 0313 0320 - -
302 SUB   0 0320 0311 0321 TRMN 304
303 ADD   0 0321 0312 0320 TR 302
304 ADD   0 0320 0312 0313 - -
305 DIV   0 0313 0311 0322 TR 300

310 DATA 171 30269 0 12345
//  multiplier A, modulus M, constant zero, seed X (any value 1..30268)

320  DATA 0 0 0
// working, working, output at 322

