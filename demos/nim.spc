// Nim
// Implementation by Jove Malcolm

// First line shows Match Sticks in pile followed by player number
// Execution pauses
// Player select match sticks to pick up using Sense P and Sense Q. Default to 1, P/Q selected each adds additional 1 to the move
// Move is displayed
// If more than 0 sticks remaining jump to First line and display matchsticks and player
// If 0 sticks remaining, display winner (player number repeated 3 times), pause execution. Reset Game, Jump to start

// Program located at 400-420 to allow for random number generator in 300-399
// Variables and constants at 1000-1013

// Speedco always starts at location 300
%IP 300
300 NOOP 0 0000 0000 0000 TR 400

// Print prompt for player move and wait for run button
400 PRINT 0 1000 1001 0 STOP 401

//Add up switches for player move
// -1 always, -1 for each switch 
401 SUB 0 1010 1013 1002 SNTRP 403
402 ADD 0 1002 1011 1002 - -
403 NOOP 0 0000 0000 0000 SNTRQ 405
404 ADD 0 1002 1011 1002 - -

// Remove player's move from stack
405 ADD 0 1000 1002 1000 - -

// Print Player Move
406 PRINT 0 1002 1002 0 - -

// Next Player
// Add 1 to player, test if 3, reset to 1 if needed and jump to beginning
407 ADD 0 1001 1011 1001 - -
408 SUB 0 1001 1013 1008 TRMN 410
409 ADD 0 1010 1011 1001 - -

// Check for Win & Display winning message
410 ADD 0 0000 1000 1000 TRZ 415
411 ADD 0 0000 1000 1000 TRMN 415

412 NOOP 0 0000 0000 0000 TR 400

415 PRINT 0 1001 1001 0000 - -
416 PRINT 0 1001 1001 0000 - -
417 PRINT 0 1001 1001 0000 - -
418 ADD 0 1010 1009 1000 STOP 400
419 NOOP 0 0000 0000 0000 TR 400

// 1000 Matchsticks left in stack
// 1001 Player 1 or 2's turn
// 1002 Current Player's move
1000 DATA 17 1 0


// 1008 Scratch Space
// 1009 Matchstick Pile Start Size 
// 1010 Constant 0
// 1011 Constant 1
// 1012 Constant -1
// 1013 Constant 3
1008 DATA 0 17 0 1 -1 3


