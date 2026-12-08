import * as fs from 'fs'
import { END_MARKER } from './tape'
import { execute, parseAndLoad, mem, getRunning, getIp, setIp, setRunning, printBuffer, elapsedMillis, tapes } from 'vm'

const source = fs.readFileSync(process.argv[2], 'utf8')

parseAndLoad(source)

setRunning(true);

while(getRunning()){
    const nextIp = execute(mem[getIp()])
    printBuffer.forEach( s => process.stdout.write(s + '\n') )
    printBuffer.length = 0
    if(typeof nextIp === "undefined"){
        console.log("HALTING FOR SAFETY")
        setRunning(false)
    }else{
        setIp(nextIp)
    }
}

//Optional ram dump
// -dA,B  -> A up through B-1
// -dA-N  -> N values starting at A
for (const arg of process.argv) {
    const match = arg.match(/^-d(\d{1,4})(?:-(\d{1,4})|\+(\d{1,4}))$/);
    if (!match) {
        continue;
    }

    const begin = Number(match[1]);
    const requestedEnd = match[2] !== undefined ? Number(match[2]) : begin + Number(match[3]);
    const end = Math.min(requestedEnd, mem.length); // exclusive

    console.log(`\n// Begin RAM dump from ${begin} to ${end - 1}`);

    // Rows align to multiples of 10; the first and last rows may be short
    let rowStart = begin;
    while (rowStart < end) {
        const rowEnd = Math.min(rowStart - (rowStart % 10) + 10, end);
        console.log(`${rowStart} DATA ${mem.slice(rowStart, rowEnd).join(" ")}`);
        rowStart = rowEnd;
    }

    console.log(`// End RAM dump from ${begin} to ${end - 1}\n`);
}

//Optionally print out tape on -J -K -L -M
for ( const tapeName of ["J", "K", "L", "M"]){
    if (process.argv.includes("-" + tapeName)){
        const recs = tapes[tapeName].getRecords()
        const hasEnd = recs.at(-1) == END_MARKER
        const len = hasEnd? recs.length -1 : recs.length
        console.log(`\n// Begin Tape ${tapeName} (${len} records)`)
        tapes[tapeName].getRecords().forEach((r, i) => {
            const c = (i === tapes[tapeName].getHead() ? "current-op" : "")
            if ( r != END_MARKER )
                console.log(`%TAPE ${tapeName} ${r.join(", ")}`)
        })
        if ( !hasEnd )
            console.log("// WARNING, tape has no EOF marker")
        console.log(`// End Tape ${tapeName} (${len} records)\n`)
    }
}

if (process.argv.includes("-t"))
    console.info(`// Execution Time : ${(elapsedMillis/1000).toFixed(2)}s`)