const express = require('express');
const multer = require('multer');
const AWS = require('aws-sdk');
const fs = require('fs');

const app = express();

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true }));

const upload = multer({ dest: 'uploads/' });

AWS.config.update({
    accessKeyId: 'test',
    secretAccessKey: 'test',
    region: 'us-east-1'
});

const s3 = new AWS.S3({
    endpoint: 'http://localhost:4566',
    s3ForcePathStyle: true
});

const dynamodb = new AWS.DynamoDB.DocumentClient({
    endpoint: 'http://localhost:4566'
});

app.get('/', (req, res) => {
    res.render('index');
});

app.post('/order', upload.single('bukti'), async (req, res) => {

    const fileContent = fs.readFileSync(req.file.path);

    await s3.upload({
        Bucket: 'cloudfood-bucket',
        Key: req.file.originalname,
        Body: fileContent
    }).promise();

    const data = {
        id: Date.now().toString(),
        nama: req.body.nama,
        menu: req.body.menu,
        jumlah: req.body.jumlah,
        bukti: req.file.originalname
    };

    await dynamodb.put({
        TableName: 'orders',
        Item: data
    }).promise();

    res.send('Pesanan berhasil! <br><a href="/">Kembali</a>');
});

app.get('/orders', async (req, res) => {

    const result = await dynamodb.scan({
        TableName: 'orders'
    }).promise();

    res.render('orders', {
        orders: result.Items
    });
});

app.listen(3000, () => {
    console.log('Server jalan di http://localhost:3000');
});