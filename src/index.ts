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

console.info(`// Execution Time : ${(elapsedMillis/1000).toFixed(2)}s`)