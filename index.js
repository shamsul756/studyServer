const express = require('express');
const dotenv = require("dotenv");
const cors = require("cors");
dotenv.config();
const app = express();
app.use(cors());

const port = process.env.LOCAL_PORT || 8000

app.get('/', (req, res) => {
    res.send('Hello World!')
});

// userName: study
// userPass:DTuhEeIGJ7alPBvK


const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = "mongodb+srv://study:DTuhEeIGJ7alPBvK@cluster0.vcnt3aw.mongodb.net/?appName=Cluster0";

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        await client.connect();

        //  additional info start
        const db = client.db("study");
        const roomsCollection = db.collection("rooms");

        app.get("/rooms", async (req, res) => {
            const cursor = roomsCollection.find();
            const result = await cursor.toArray();
            res.send(result)
        });

        app.get("/rooms/:roomsId", async (req, res) => {
            const { roomsId } = req.params;
            const query = { _id: new ObjectId(roomsId) };
            const result = await roomsCollection.findOne(query);
            res.send(result)
        });






        //aditonal info end
        // Send a ping to confirm a successful connection
        await client.db("admin").command({ ping: 1 });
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