const express = require('express');
const dotenv = require("dotenv");
const cors = require("cors");
dotenv.config();
const app = express();
app.use(cors());
app.use(express.json())

const port = process.env.LOCAL_PORT || 8000

app.get('/', (req, res) => {
    res.send('Hello World!')
});

// userName: study
// userPass:DTuhEeIGJ7alPBvK


const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require('jose-cjs');
const uri = process.env.MONGO_DB_URI;

const JWKS = createRemoteJWKSet(
    new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));


console.log(JWKS);

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

const logger = (req, res, next) => {
    console.log(`${req.method} | ${req.url}`);
    next();
};

const verifyToken = async (req, res, next) => {
    const { authorization } = req.headers;
    const token = authorization?.split(" ")[1];
    // console.log(token);
    if (!token) {
        return res.status("401").json({ messeage: "unauthorize" })
    }
    try {
        const JWKS = createRemoteJWKSet(
            new URL('https://study-phi-coral.vercel.app/api/auth/jwks')
        )
        const { payload } = await jwtVerify(token, JWKS)
        req.user = payload;

    } catch (error) {

        return res.status("401").json({ messeage: "unauthorize" })
    }

    next();
};

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();

        //  additional info start
        const db = client.db("study");
        const roomsCollection = db.collection("rooms");
        const enrollmentCollection = db.collection("enrollment");

        app.get("/rooms", async (req, res) => {
            const { search } = req.query;

            let cursor;


            if (search) {
                // cursor = roomsCollection.find({
                //     title: { $regex: search, $options: "i" }
                // });
                cursor = roomsCollection.find({
                    $or: [
                        { floor: { $regex: search, $options: "i" } },
                        { name: { $regex: search, $options: "i" } },

                    ]


                })

            } else {
                cursor = roomsCollection.find();
            }

            const result = await cursor.toArray();
            console.log(result, "result");
            res.send(result);
        });
        // add room
        app.post("/rooms", verifyToken, async (req, res) => {
         
            try {
                const roomData = req.body;

                const result = await roomsCollection.insertOne({
                    ...roomData,
                    ownerId: req.user.id,
                    ownerEmail: req.user.email,
                    enrollCount: 0,
                    createdAt: new Date(),
                });

                res.status(201).json(result);
            } catch (error) {
                console.error(error);

                res.status(500).json({
                    message: "Failed to create room",
                });
            }
        });
        // end processing
        // my-listing
        app.get("/my-listings/:userId", verifyToken, async (req, res) => {
            const { userId } = req.params;

            const result = await roomsCollection.find({
                ownerId: userId,
            }).toArray();

            res.send(result);
        });
        // end processing
        app.get("/rooms/:roomsId", logger, verifyToken
            , async (req, res) => {
                const { roomsId } = req.params;
                const query = { _id: new ObjectId(roomsId) };
                const result = await roomsCollection.findOne(query);
                res.send(result)
            });

        app.get("/enrollments/:userId", async (req, res) => {
            const { userId } = req.params;
            console.log(userId);
            const result = await enrollmentCollection.find({ userId: userId }).toArray();
            res.send(result)
        })

        app.patch("/enrollments/:roomsId", verifyToken, async (req, res) => {
            const { roomsId } = req.params;
            const enrollmentData = req.body;
            const room = await roomsCollection.findOne({ _id: new ObjectId(roomsId) });

            if (!room) {
                res.status(404).json({ messeage: 'room not found' })
            };

            await roomsCollection.updateOne({ _id: new ObjectId(roomsId) }, {
                $inc: { enrollCount: 1 },
                $set: {
                    lastEnrollAt: new Date(),
                },
            });
            const result = await enrollmentCollection.insertOne({
                ...enrollmentData,
                enrolledAt: new Date(),

            });
            res.send(result)

        });
        app.delete("/enrollments/:enrollmentId", verifyToken, async (req, res) => {
            const { enrollmentId } = req.params;

            const result = await enrollmentCollection.deleteOne({
                _id: new ObjectId(enrollmentId)
            });

            res.send(result);
        });
        app.get("/featured", async (req, res) => {
            const cursor = roomsCollection.find().limit(6); // This works fine!
            const result = await cursor.toArray();
            res.send(result);
        });





        //aditonal info end
        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);







app.listen(port, () => {
    console.log(`Example app listening on port ${port}`)
})