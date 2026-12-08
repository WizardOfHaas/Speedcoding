enum OP {
    READ_FORWARD,
    READ_BACKWARD,
    SKIP_FORWARD,
    SKIP_BACKWARD,
    REWIND,
    WRITE,
    END_FILE        
}

//See page 14 of documentation
const NOTE_1 = [OP.READ_FORWARD, OP.READ_BACKWARD, OP.SKIP_FORWARD, OP.SKIP_BACKWARD, OP.REWIND]
const NOTE_2 = [OP.READ_FORWARD, OP.READ_BACKWARD, OP.SKIP_FORWARD, OP.SKIP_BACKWARD, OP.END_FILE]

export const END_MARKER: Array<number> = []

export class Tape{
    records: Array<Array<number>>
    currRecord: number

    lastOp: OP

    constructor(){
        this.records = [[0]] //Placeholder
        this.currRecord = 0
    }

    getRecords(){
        return this.records
    }

    getHead(){
        return this.currRecord
    }

    clearRecords(){
        this.records = []
        this.lastOp = OP.REWIND
    }

    /**
     * Write
     * Read
     * Skip F
     * Skip B
     * Rewind
     * End file
     */

    write(record: Array<number>){
        if ( ![OP.WRITE, OP.REWIND].includes(this.lastOp))
            throw `Invalid tape state ${OP[this.lastOp]} for Write`
        this.records[this.currRecord] = record
        this.records.length = this.currRecord + 1
        this.currRecord++
        this.lastOp = OP.WRITE
    }

    readForward(): Array<number>{
        if ( !NOTE_1.includes(this.lastOp))
            throw `Invalid tape state ${OP[this.lastOp]} for Read Forward`
        const record = this.records[this.currRecord]
        this.currRecord++
        this.lastOp = OP.READ_FORWARD
        return record
    }

    skipForward(){
        if ( !NOTE_1.includes(this.lastOp))
            throw `Invalid tape state ${OP[this.lastOp]} for Skipe Forward`
        this.lastOp = OP.SKIP_FORWARD
        this.currRecord++
    }

    skipBackwards(){
        if ( !NOTE_2.includes(this.lastOp))
            throw `Invalid tape state ${OP[this.lastOp]} for Skipe Backwards`
        this.lastOp = OP.SKIP_BACKWARD
        this.currRecord-- //NO PROTECTION
    }

    rewind(){
        if ( this.lastOp == OP.WRITE)   //Anything but write is OK
            throw `Invalid tape state ${OP[this.lastOp]} for Rewind`
        this.lastOp = OP.REWIND
        this.currRecord = 0
    }

    endFile(){
        if ( this.lastOp != OP.WRITE)   //ONLY after wrute
            throw `Invalid tape state ${OP[this.lastOp]} for End File`
        this.write(END_MARKER)
        this.lastOp = OP.END_FILE
    }

}