This is a partial implementation of Speedcoding, as described here:

https://archive.computerhistory.org/resources/access/text/2018/02/102678975-05-01-acc.pdf

# How to SpeedCode locally
This is a TS implementation, mainly so I can have data types for my sloppy code. To build and run just:

 * `npm i` to install dependencies
 * `npm run preview` to build and launch a web server
 * OR `npm run dev` to launch a dev server with hot module replacement 


And then open the displayed URL in your browser. That will take you to the web frontend.

I'm planning to have a command line entry point aswell, but the web front makes debugging way easier.

# How to SpeedCode on the web
This is the same implementation, hosted on my website. To use, just visit:

[https://adventofcomputing.com/Speedcoding/](https://adventofcomputing.com/Speedcoding/)



# I've modified the spec!
In order to make SpeedCo usable (without access to a 701 machine room) I've added a few extra comamnds.

The new `DATA` operation lets you load data into memory, for example:

`0100 DATA 1 2 3 4`

Will load `1 2 3 4` into memory starting at address `100`.

`%IP XXXX` will set the initial instruction pointer to `XXXX`.

And finally, we have tape. To load tape use the `%TAPE X` command. That will load a single record to tape `X`. The available tape drives right now are `J` and `K`. Each `%TAPE` command loads a single record. To load multiple records you hit multiple `%TAPE` commands.

# How to deploy on Github Pages

Set up GitHub Pages under Settings > Pages to deploy from the `main` branch `/docs` folder.

To deploy a new version do an `npm run build`. The output will be placed in `/docs`.

After pushing this to GitHub it will automatically replace the old version.
