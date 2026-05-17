var http = require('http');
var fs = require('fs');
var path = require('path');

var PORT = 3000;
var DIR = __dirname;

var MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.csv': 'text/csv',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

http.createServer(function (req, res) {
  var url = req.url === '/' ? '/index.html' : req.url;
  var filePath = path.join(DIR, url.split('?')[0]);
  var ext = path.extname(filePath).toLowerCase();

  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, function () {
  console.log('Server running at http://localhost:' + PORT);
});
