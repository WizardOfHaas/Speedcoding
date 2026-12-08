import { Tape, END_MARKER } from './tape'
import { Drum } from './drum'

type TExpression = {
    LOC: number,
    sign: boolean,
    R: number,
    OP1: number,
    OP2: number,
    D: number,
    A: number,
    B: number,
    L: number,
    C: number
}

type TOperation = {
    identifier: string,
    code: number,
    //This may need to return an address for next execution...
    //  Or I could just do the global state thing
    execute: (exp: TExpression) => number,
    timing?: (exp: TExpression) => number //In milliseconds
}

export let mem = Array(1024).fill(0)
export let RA = 0;
export let RB = 0;
export let RC = 0;
export let IP = 0;
export let AC = 0;
export let running = false

//Sense switches
export let senseP = false
export let senseQ = false

export function getIp(){
    return IP
}

export function setIp(n){
    IP = n
}

export function setSenseP(b: boolean){
    senseP = b
}

export function setSenseQ(b: boolean){
    senseQ = b
}

export function getRunning(){
    return running
}

export function setRunning(b){
    running = b
}

/**
 * My fake tapes: J, K, L, M
 * These are initialized with the %TAPE X directive
 * Where X is the tape drive to load
 */
export let tapes = {
    "J": new Tape(),
    "K": new Tape(),
    "L": new Tape(),
    "M": new Tape()
}

/**
 * My fake drums: P and Q
 * These are not initiated... I don't think?
 */
export let drums = {
    "P": new Drum(),
    "Q": new Drum()
}

/**
 * Print goes here, to be picked up later
 */
export let printBuffer: Array<string> = []


function readForwardTapeOP(code: number, tapeID : string ) : TOperation {
    return {
        identifier: "RFTP" + tapeID,
        code,
        execute:(exp) => {
            let record = tapes[tapeID].readForward();
            if ( record == END_MARKER )
                return exp.LOC+2    //TODO: P23, EOF Skip will also skip the current instruction's OP2
            mem.splice(Q(exp, "A"), Q(exp, "B") - Q(exp, "A") + 1, ...record.slice(0, Q(exp, "B") - Q(exp, "A") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 14 + 1.6 * (Q(exp, "B") - Q(exp, "A") + 1)
    }
}

function endFileTapeOp(code: number, tapeID : string ) : TOperation {
    return {
        identifier: "EFTP" + tapeID,
        code,
        execute:(exp) => {
            tapes[tapeID].endFile();
            return exp.LOC + 1
        },
        timing: (exp) => 690 //Six feet of tape
    }
}

function rewindTapeOp(code: number, tapeID : string ) : TOperation {
    //The Type 726 Tape Drive rewound at 75ips
    //The Type 727 did 500ips
    const inchesPerSec = 75; 
    const feetPerTape = 1400
    const wordsPerTape = 200000
    const feetPerWord = feetPerTape / wordsPerTape
    const inchesPerWord = feetPerWord * 12;
    const secondsPerWord = inchesPerWord / inchesPerSec
    const millisPerWord = secondsPerWord * 1000;

    //Store the number of words at rewind time and
    //use it to calculate the timing. Ugly.
    let wordsForTiming = 0;

    return {
        identifier: "RWTP" + tapeID,
        code,
        execute: (exp) => {
            wordsForTiming = tapes[tapeID].records.reduce((sum, record) => sum + record.length, 0)
            tapes[tapeID].rewind();
            return exp.LOC + 1
        },
        timing: (exp) => 10 * wordsForTiming * millisPerWord
    }
}

const OP1s: Record<number, TOperation> = {
    /**
     * Math Operations
     */

    658: {
        identifier: "ADD",
        code: 658,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] + mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 4.2
    },

    696: {
        identifier: "SUB",
        code: 696,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] - mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 4.368
    },

    699: {
        identifier: "ADDAB",
        code: 699,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] + Math.abs(mem[Q(exp, "B")])
            return exp.LOC + 1
        },
        timing: (exp) => 4.428
    },

    703: {
        identifier: "ABADD",
        code: 703,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.abs(mem[Q(exp, "A")]) + Math.abs(mem[Q(exp, "B")])
            return exp.LOC + 1
        },
        timing: (exp) => 4.656
    },

    707: {
        identifier: "SUBAB",
        code: 707,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] - Math.abs(mem[Q(exp, "B")])
            return exp.LOC + 1
        },
        timing: (exp) => 4.428
    },

    
    711: {
        identifier: "ABSUB",
        code: 711,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.abs(mem[Q(exp, "A")]) - Math.abs(mem[Q(exp, "B")])
            return exp.LOC + 1
        },
        timing: (exp) => 4.656
    },

    715: {
        identifier: "MPY",
        code: 715,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] * mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 3.546
    },

    731: {
        identifier: "NGMPY",
        code: 731,
        execute: (exp) => {
            mem[Q(exp, "C")] = -1 * mem[Q(exp, "A")] * mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 3.714
    },

    734: {
        identifier: "DIV",
        code: 734,
        execute: (exp) => {
            mem[Q(exp, "C")] = mem[Q(exp, "A")] / mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 3.666
    },
    
    748: {
        identifier: "NGDIV",
        code: 748,
        execute: (exp) => {
            mem[Q(exp, "C")] = -1 * mem[Q(exp, "A")] / mem[Q(exp, "B")]
            return exp.LOC + 1
        },
        timing: (exp) => 3.834
    },

    782: {
        identifier: "SQRT",
        code: 782,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.sqrt(mem[Q(exp, "A")])
            return exp.LOC + 1
        },
        timing: (exp) => 8.9
    },

    780: {
        identifier: "SINE",
        code: 780,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.sin(mem[Q(exp, "A")])
            return exp.LOC + 1
        },
        timing: (exp) => 13
    },

    781: {
        identifier: "ARTAN",
        code: 781,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.atan(mem[Q(exp, "A")])
            return exp.LOC + 1
        },
        timing: (exp) => 13
    },

    783: {
        identifier: "EXP",
        code: 783,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.E ** mem[Q(exp, "A")]
            return exp.LOC + 1
        },
        timing: (exp) => 13
    },

    784: {
        identifier: "LN",
        code: 784,
        execute: (exp) => {
            mem[Q(exp, "C")] = Math.log(mem[Q(exp, "A")])
            return exp.LOC + 1
        },
        timing: (exp) => 33
    },

    690: {
        identifier: "MOVE",
        code: 690,
        execute: (exp) => {
            mem.splice(Q(exp, "C"), Q(exp, "B") - Q(exp, "A") + 1, ...mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 3.18 + 0.816 * (Q(exp, "B") - Q(exp, "A") + 1)
    },

    /**
     * Tape and Drum
     */
    532: {
        identifier: "WRTPJ",
        code: 532,
        execute: (exp) => {
            tapes['J'].write(mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 14 + 1.6 * (Q(exp, "B") - Q(exp, "A") + 1)
    },

    533: {
        identifier: "WRTPK",
        code: 533,
        execute: (exp) => {
            tapes['K'].write(mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 14 + 1.6 * (Q(exp, "B") - Q(exp, "A") + 1)
    },

    534: {
        identifier: "WRTPL",
        code: 534,
        execute: (exp) => {
            tapes['L'].write(mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 14 + 1.6 * (Q(exp, "B") - Q(exp, "A") + 1)
    },

    535: {
        identifier: "WRTPM",
        code: 535,
        execute: (exp) => {
            tapes['M'].write(mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        },
        timing: (exp) => 14 + 1.6 * (Q(exp, "B") - Q(exp, "A") + 1)
    },

    435: readForwardTapeOP(435, "J"),
    437: readForwardTapeOP(437, "K"),
    439: readForwardTapeOP(439, "L"),
    441: readForwardTapeOP(441, "M"),

    556: {
        identifier: "SFTPJ",
        code: 556,
        execute: (exp) => {
            tapes['J'].skipForward()
            return exp.LOC + 1
        },
        timing: (exp) => 14
    },

    546: {
        identifier: "SBTPJ",
        code: 546,
        execute: (exp) => {
            tapes['J'].skipBackwards()
            return exp.LOC + 1
        },
        timing: (exp) => 14
    },

    564: endFileTapeOp(564, "J"),
    566: endFileTapeOp(566, "K"),
    568: endFileTapeOp(568, "L"),
    570: endFileTapeOp(570, "M"),

    572: rewindTapeOp(572, "J"),
    574: rewindTapeOp(574, "K"),
    576: rewindTapeOp(576, "L"),
    578: rewindTapeOp(578, "M"),

    497: {
        identifier: "WRDRP",
        code: 497,
        execute: (exp) => {
            drums['P'].write(exp.C, mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        }
    },

    498: {
        identifier: "WRDRQ",
        code: 498,
        execute: (exp) => {
            drums['Q'].write(exp.C, mem.slice(Q(exp, "A"), Q(exp, "B") + 1))
            return exp.LOC + 1
        }
    },

    526: {
        identifier: "RFDRP",
        code: 526,
        execute: (exp) => {
            mem.splice(Q(exp, "A"), Q(exp, "B") - Q(exp, "A") + 1, ...drums['P'].read(exp.C, Q(exp, "B") - Q(exp, "A")))
            return exp.LOC + 1
        }
    },
    
    528: {
        identifier: "RFDRQ",
        code: 528,
        execute: (exp) => {
            mem.splice(Q(exp, "A"), Q(exp, "B") - Q(exp, "A") + 1, ...drums['Q'].read(exp.C, Q(exp, "B") - Q(exp, "A")))
            return exp.LOC + 1
        }
    },

    /**
     * Extras
     */
    751: {
        identifier: "NOOP",
        code: 751,
        execute: (exp) => {
            return exp.LOC + 1
        },
        timing: (exp) => 2.736
    },

    580: { //I need to change this to only print what's asked for, not 5 each line
        identifier: "PRINT",
        code: 580,
        execute: (exp) => {
            const qa = Q(exp, "A")
            const qb = Q(exp, "B")
            if(qa > qb){
                return exp.LOC + 1
            }

            let line = ""
            for(let i = 0; i < qb - qa + 1; i++) {
                if ( i % 5 == 0){
                    if ( line )
                        printBuffer.push(line)
                    line = "";
                    line = Q(exp, "C") + " " + (i / 5) + " |";
                }
                line += " "  + mem[qa + i];
            }
            if ( line )
                printBuffer.push(line)

            return exp.LOC + 1
        },
        timing: (exp) => 2.896 //This is the smallest average
    },
}

const OP2s: Record<number, TOperation> = {
    104: {
        identifier: "TR",
        code: 104,
        execute: (exp) => {
            return exp.D
        }
    },

    109: {
        identifier: "TRPL",
        code: 109,
        execute: (exp) => {
            if(mem[Q(exp, "C")] > 0){
                return exp.D
            }else{
                return exp.LOC + 1
            }
        }
    },

    112: {
        identifier: "TRZ",
        code: 112,
        execute: (exp) => {
            if(mem[Q(exp, "C")] === 0){
                return exp.D
            }else{
                return exp.LOC + 1
            }
        }
    },

    
    117: {
        identifier: "SNTRP",
        code: 117,
        execute: (exp) => {
            console.log(senseP)
            if(senseP){
                return exp.D
            }else{
                return exp.LOC + 1
            }
        }
    },

    120: {
        identifier: "SNTRQ",
        code: 120,
        execute: (exp) => {
            if(senseQ){
                return exp.D
            }else{
                return exp.LOC + 1
            }
        }
    },

    115: {
        identifier: "TRMN",
        code: 115,
        execute: (exp) => {
            if(mem[Q(exp, "C")] < 0){
                return exp.D
            }else{
                return exp.LOC + 1
            }
        }
    },

    152: {
        identifier: "SKRA",
        code: 152,
        execute: (exp) => {
            if(RA == exp.D){
                return exp.LOC + 2
            }

            return exp.LOC + 1
        }
    },

    159: {
        identifier: "SKRB",
        code: 159,
        execute: (exp) => {
            if(RB == exp.D){
                return exp.LOC + 2
            }

            return exp.LOC + 1
        }
    },

    162: {
        identifier: "SKRC",
        code: 162,
        execute: (exp) => {
            if(RC == exp.D){
                return exp.LOC + 2
            }

            return exp.LOC + 1
        }
    },

    128: {
        identifier: "TIA",
        code: 128,
        execute: (exp) => {
            RA = mod1024(RA + 1)
            return exp.D
        }
    },

    126: {
        identifier: "TIB",
        code: 126,
        execute: (exp) => {
            RB = mod1024(RB + 1)
            return exp.D
        }
    },

    125: {
        identifier: "TIC",
        code: 125,
        execute: (exp) => {
            RC = mod1024(RC + 1)
            return exp.D
        }
    },

    130: {
        identifier: "TIAB",
        code: 130,
        execute: (exp) => {
            RA = mod1024(RA + 1)
            RB = mod1024(RB + 1)
            return exp.D
        }
    },

    127: {
        identifier: "TIBC",
        code: 127,
        execute: (exp) => {
            RB = mod1024(RB + 1)
            RC = mod1024(RC + 1)
            return exp.D
        }
    },

    129: {
        identifier: "TIAC",
        code: 129,
        execute: (exp) => {
            RA = mod1024(RA + 1)
            RC = mod1024(RC + 1)
            return exp.D
        }
    },

    131: {
        identifier: "TIABC",
        code: 131,
        execute: (exp) => {
            RA = mod1024(RA + 1)
            RB = mod1024(RB + 1)
            RC = mod1024(RC + 1)
            return exp.D
        }
    },

    138: {
        identifier: "TDABC",
        code: 138,
        execute: (exp) => {
            RA = mod1024(RA - 1)
            RB = mod1024(RB - 1)
            RC = mod1024(RC - 1)
            return exp.D
        }
    },

    135: {
        identifier: "TDA",
        code: 135,
        execute: (exp) => {
            RA = mod1024(RA - 1)
            return exp.D
        }
    },

    132: {
        identifier: "TDC",
        code: 132,
        execute: (exp) => {
            RC = mod1024(RC - 1)
            return exp.D
        }
    },


    139: {
        identifier: "SETRA",
        code: 139,
        execute: (exp) => {
            RA = mod1024(exp.D)
            return exp.LOC + 1
        }
    },

    250: {
        identifier: "SETRB",
        code: 250,
        execute: (exp) => {
            RB = mod1024(exp.D)
            return exp.LOC + 1
        }
    },

    145: {
        identifier: "SETRC",
        code: 145,
        execute: (exp) => {
            RC = mod1024(exp.D)
            return exp.LOC + 1
        }
    },

    199: {
        identifier: "RADDA",
        code: 199,
        execute: (exp) => {
            AC = unpack(mem[exp.D]).A;
            return exp.LOC + 1
        }
    },

    202: {
        identifier: "RADDB",
        code: 202,
        execute: (exp) => {
            AC = unpack(mem[exp.D]).B;
            return exp.LOC + 1
        }
    },

    205: {
        identifier: "RADDC",
        code: 205,
        execute: (exp) => {
            AC = unpack(mem[exp.D]).C;
            return exp.LOC + 1
        }
    },

    208: {
        identifier: "RADDD",
        code: 208,
        execute: (exp) => {
            AC = unpack(mem[exp.D]).D;
            return exp.LOC + 1
        }
    },

    177: {
        identifier: "ADDA",
        code: 177,
        execute: (exp) => {
            AC += unpack(mem[exp.D]).A;
            return exp.LOC + 1
        }
    },

    184: {
        identifier: "ADDB",
        code: 184,
        execute: (exp) => {
            AC += unpack(mem[exp.D]).B;
            return exp.LOC + 1
        }
    },

    190: {
        identifier: "ADDC",
        code: 190,
        execute: (exp) => {
            AC += unpack(mem[exp.D]).C;
            return exp.LOC + 1
        }
    },

    193: {
        identifier: "ADDD",
        code: 193,
        execute: (exp) => {
            AC += unpack(mem[exp.D]).D;
            return exp.LOC + 1
        }
    },

    211: {
        identifier: "SUBA",
        code: 211,
        execute: (exp) => {
            AC -= unpack(mem[exp.D]).A;
            return exp.LOC + 1
        }
    },

    216: {
        identifier: "SUBB",
        code: 216,
        execute: (exp) => {
            AC -= unpack(mem[exp.D]).B;
            return exp.LOC + 1
        }
    },

    221: {
        identifier: "SUBC",
        code: 221,
        execute: (exp) => {
            AC -= unpack(mem[exp.D]).C;
            return exp.LOC + 1
        }
    },

    226: {
        identifier: "SUBD",
        code: 226,
        execute: (exp) => {
            AC -= unpack(mem[exp.D]).D;
            return exp.LOC + 1
        }
    },
    
    251: {
        identifier: "STA",
        code: 251,
        execute: (exp) => {
            let i = unpack(mem[exp.D]);
            i.A = AC;
            mem[exp.D] = pack(i);
            return exp.LOC + 1
        }
    },
        
    252: {
        identifier: "STB",
        code: 252,
        execute: (exp) => {
            let i = unpack(mem[exp.D]);
            i.B = AC;
            mem[exp.D] = pack(i);
            return exp.LOC + 1
        }
    },
    
    235: {
        identifier: "STC",
        code: 235,
        execute: (exp) => {
            let i = unpack(mem[exp.D]);
            i.C = AC;
            mem[exp.D] = pack(i);
            return exp.LOC + 1
        }
    },

    244: {
        identifier: "STD",
        code: 244,
        execute: (exp) => {
            let i = unpack(mem[exp.D]);
            i.D = AC;
            mem[exp.D] = pack(i);
            return exp.LOC + 1
        }
    },

    123: {
        identifier: "STOP",
        code: 123,
        execute: (exp) => {
            running = false
            return exp.D
        }
    }
}

let OP1Map: Record<string, TOperation> = {}
let OP2Map: Record<string, TOperation> = {}

//Invert OP1 and OP2 records to create string -> operation maps
Object.keys(OP1s).forEach((opCode) => {
    const op = OP1s[opCode]
    OP1Map[op.identifier] = op
})

Object.keys(OP2s).forEach((opCode) => {
    const op = OP2s[opCode]
    OP2Map[op.identifier] = op
})

//Handles indirect indexing
function Q(exp: TExpression, arg: string): number{
    const litAddress = exp[arg]

    const Rs = [{ //0
        "A": (exp: TExpression) => exp.A,
        "B": (exp: TExpression) => exp.B,
        "C": (exp: TExpression) => exp.C
    },{ //1
        "A": (exp: TExpression) => exp.A,
        "B": (exp: TExpression) => exp.B,
        "C": (exp: TExpression) => mod1024(exp.C + RC)
    },{ //2
        "A": (exp: TExpression) => exp.A,
        "B": (exp: TExpression) => mod1024(exp.B + RB),
        "C": (exp: TExpression) => exp.C
    },{ //3
        "A": (exp: TExpression) => exp.A,
        "B": (exp: TExpression) => mod1024(exp.B + RB),
        "C": (exp: TExpression) => mod1024(exp.C + RC)
    },{ //4
        "A": (exp: TExpression) => mod1024(exp.A + RA),
        "B": (exp: TExpression) => exp.B,
        "C": (exp: TExpression) => exp.C
    },{ //5
        "A": (exp: TExpression) => mod1024(exp.A + RA),
        "B": (exp: TExpression) => exp.B,
        "C": (exp: TExpression) => mod1024(exp.C + RC)
    },{ //6
        "A": (exp: TExpression) => mod1024(exp.A + RA),
        "B": (exp: TExpression) => mod1024(exp.B + RB),
        "C": (exp: TExpression) => exp.C
    },{ //7
        "A": (exp: TExpression) => mod1024(exp.A + RA),
        "B": (exp: TExpression) => mod1024(exp.B + RB),
        "C": (exp: TExpression) => mod1024(exp.C + RC)
    }]

    return Rs[exp.R][arg](exp)
}

function decToBin(i: number | bigint, n: number): Array<0 | 1>{
    const bits = i.toString(2).split("").map(b => parseInt(b) as 0 | 1).slice(0, n)
    return Array(n - bits.length).fill(0).concat(bits)
}

function binToDec(bits: Array<0 | 1>, start?: number, len?: number): number{
    if(typeof start !== "undefined" && typeof len !== "undefined"){
        bits = bits.slice(start, start + len)
    }

    return parseInt(bits.join(""), 2)
}

export function pack(exp: TExpression): bigint{
    const bits = [
        0, //Sign
        0, //Pad
        ...decToBin(exp.R, 3),
        0, //Pad
        ...decToBin(exp.OP1, 12),
        ...decToBin(exp.OP2, 8),
        ...decToBin(exp.D, 10),
        0, //Pad
        ...decToBin(exp.A, 10),
        ...decToBin(exp.B, 10),
        0, 0, //Pad
        ...decToBin(exp.L, 3),
        ...decToBin(exp.C, 10)
    ]

    return BigInt("0b" + bits.join(""))
}

export function unpack(n: bigint, l?: number): TExpression{
    const bits = decToBin(n, 72)

    return {
        LOC: l ?? 0,
        sign: true,//IGNORE FOR NOW
        R: binToDec(bits, 2, 3),
        OP1: binToDec(bits, 6, 12),
        OP2: binToDec(bits, 18, 8),
        D: binToDec(bits, 26, 10),
        A: binToDec(bits, 37, 10),
        B: binToDec(bits, 47, 10),
        L: binToDec(bits, 59, 3),
        C: binToDec(bits, 62, 10)
    }
}

export function prettyOp(exp: TExpression){
    let pretty = ""

    if(exp.OP1 in OP1s){
        pretty += OP1s[exp.OP1].identifier
    }

    if(exp.OP2 in OP2s){
        pretty += " " + OP2s[exp.OP2].identifier
    }

    return pretty
}

function loadExpToMem(exp: TExpression){
    mem[exp.LOC] = pack(exp)
}

/*
    String expression format
    LOC OP1 R A B C OP2 D
    IF OP2 or D are empty, they must be -
*/
function strToExp(s: string): TExpression{
    const parts = s.trim().split(/\s+/)

    if(parts.length < 8){
        alert("THAT'S NOT SPEEDCODING!")
    }

    if(!(parts[1] in OP1Map)){
        console.log("Unknown OP1: " + parts[1])
        return unpack(BigInt(0))
    }

    if(parts[6] !== '-' && !(parts[6] in OP2Map)){
        console.log("Unknown OP2: " + parts[6])
        return unpack(BigInt(0))
    }

    return {
        LOC: parseInt(parts[0]),
        sign: true,
        OP1: OP1Map[parts[1]].code,
        R: parseInt(parts[2]),
        A: parseInt(parts[3]),
        B: parseInt(parts[4]),
        L: 0,
        C: parseInt(parts[5]),
        OP2: parts[6] === '-' ? 0 : OP2Map[parts[6]].code,
        D: parts[7] === '-' ? 0 : parseInt(parts[7])
    }
}

export function unpackNumber(i: bigint): number{
    const bits = decToBin(i, 72)

    const f = binToDec(bits, 1, 35)
    const e = binToDec(bits, 37, 17)

    console.log("decode", f, e)

    return f * 10 ** e
}

export function resetHard(){
    mem = Array(1024).fill(0)
    elapsedMillis = 0
    clearTapes()
    rewindTapes()
    clearPrinter()
}

export function clearPrinter(){
    printBuffer = []
}

export function clearTapes(){
    tapes['J'].clearRecords()
    tapes['K'].clearRecords()
    tapes['L'].clearRecords()
    tapes['M'].clearRecords()
}

export function rewindTapes(){
    tapes['J'].rewind()
    tapes['K'].rewind()
    tapes['L'].rewind()
    tapes['M'].rewind()
}

function preloadTransfer(srcStart: number, srcEnd: number, dest: number | "-", device: string){
    if(device in tapes){
        tapes[device].write(mem.slice(srcStart, srcEnd))
    }else if(device in drums && dest !== "-"){
        drums[device].write(dest, mem.slice(srcStart, srcEnd))
    }
}

/**
 * This is where we do memory map restrictions
 * 0-299 are restricted for SpeedCo interpreter
 * 1014-1023 are restricted for .... something
 */
const preloadRegex = /^([0-9]{4})\s+([0-9]{4})\s+([0-9]{4}|\-)\s+(J|K|L|M|P|Q)/
export function parseAndLoad(s: string){
    resetHard()

    s.split("\n").forEach((l) => {
        //Remove any trailing comments and whitespace
        l = l.replace(/\/\/.*$/, '').trim();

        //Test if this is a for a valid address
        const parts = l.split(" ")
        if(!l.startsWith("%") && (parseInt(parts[0]) < 300 || parseInt(parts[0]) > 1013)){
            //Just ignore it
            return
        }

        //Test if line is expression or data directive
        if(/DATA/.test(l)){
            const parts = l.split(/\s+/)
            let addr = parseInt(parts[0])

            parts.slice(2).forEach((i) => {
                mem[addr] = parseFloat(i)
                addr++
            })
        }else if(/[0-9]+\s+[A-Z]+\s+[0-9]\s+[0-9]+\s+[0-9]+\s+[0-9]+\s+[A-Z\-]+\s+[0-9\-]+/.test(l)){
            //Proccess speedco instructions
            const exp = strToExp(l)
            loadExpToMem(exp)
        }else if(preloadRegex.test(l)){
            //Proccess load instructions(pg 27)
            //These will transfer data from memory to tape or drum prior to execution
            const [srcStart, srcEnd, dest, device] = preloadRegex.exec(l)?.slice(1, 5)
            preloadTransfer(parseInt(srcStart), parseInt(srcEnd), dest === "-" ? dest : parseInt(dest), device)
        }else if(/^%IP/.test(l)){
            const parts = l.split(' ')
            IP = parseInt(parts[1])
        }else if(/^%TAPE/.test(l)){
            /*
            * Tape loading
            * This is an anachronism, but makes it so that we can define a whole initial state in one file
            */
            l.trim().split(/\s+/)
            const parts = l.split(/\s+/)

            if(parts[1] in tapes){
                tapes[parts[1]].write(parts.slice(2).map((s) => parseFloat(s)))
            }
        }
    })

    for ( let t of ['J','K','L', 'M'])
        if ( tapes[t].getRecords().length )
            tapes[t].endFile();

    //Rewind the tapes!
    rewindTapes()
}

function mod1024(n) {
    return ((n % 1024) + 1024) % 1024;
}

//The aggregate simulated wall time of all instructions
//executed so far. This VM does not delay or throttle,
//the caller may use this to acheive realistic speeds
//where appropriate
export let elapsedMillis = 0;

//Returns undefined if the expression is not a valid operation,
//callers should treat that as a halt (or leave IP alone when stepping)
export function executeExp(exp: TExpression) : number | undefined {
    //printState()
    let nextIp: number | undefined = undefined
    let timing = 0

    //Update AC
    const {A, B, C} = unpack(mem[25])
    RA = mod1024(A)
    RB = mod1024(B)
    RC = mod1024(C)

    if(exp.OP1 in OP1s && !(exp.OP2 in OP2s)){
        //console.log("Running OP1: " + OP1s[exp.OP1].identifier)
        nextIp = OP1s[exp.OP1].execute(exp)
        timing += OP1s[exp.OP1].timing?.(exp) ?? 0
    }

    if(exp.OP1 in OP1s && exp.OP2 in OP2s){
        //console.log("Running OP1: " + OP1s[exp.OP1].identifier)
        OP1s[exp.OP1].execute(exp)
        timing += OP1s[exp.OP1].timing?.(exp) ?? 0

        //console.log("Running OP2: " + OP2s[exp.OP2].identifier)
        nextIp = OP2s[exp.OP2].execute(exp)
        timing += OP2s[exp.OP2].timing?.(exp) ?? 0
    }

    //For simulation safety always add some time
    if ( timing == 0 ){
        //console.warn("No simulated time elapsed for operation " + prettyOp(exp))
        timing += 10
    }

    elapsedMillis += timing;

    //Set 0025 to hold Ra/b/c
    mem[25] = pack({
        sign: true,
        LOC: 25,
        R: 0,
        OP1: 0,
        OP2: 0,
        D: 0,
        L: 0,

        A: mod1024(RA),
        B: mod1024(RB),
        C: mod1024(RC)
    })

    return nextIp
}

export function execute(v: bigint){
    return executeExp(unpack(v, IP))
}

export function step(){
    const nextIp = execute(mem[IP])

    if(typeof nextIp !== 'undefined'){
        IP = nextIp
    }
}