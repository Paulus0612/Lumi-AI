using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Lumi AI")]
[assembly: AssemblyVersion("2.2.0.0")]
[assembly: AssemblyProduct("Lumi AI")]

class Lumi {
    const int Port = 28765;
    const string Host = "127.0.0.1:28765";
    static Dictionary<string,byte[]> assets = new Dictionary<string,byte[]>();
    static string Mime(string path) {
        switch(Path.GetExtension(path)) {
            case ".html":return "text/html; charset=utf-8";
            case ".js":return "text/javascript; charset=utf-8";
            case ".css":return "text/css; charset=utf-8";
            case ".png":return "image/png";
            case ".svg":return "image/svg+xml";
            case ".webmanifest":return "application/manifest+json";
            case ".woff2":return "font/woff2";
            case ".txt":return "text/plain; charset=utf-8";
            default:return path=="/api/model"?"application/json":"application/octet-stream";
        }
    }
    static void Serve(object state) {
        using(var socket=(TcpClient)state) {
            try {
                socket.ReceiveTimeout=3500;
                socket.SendTimeout=8000;
                var stream=socket.GetStream();
                var request=new StringBuilder();
                while(request.Length<8192) {
                    int c=stream.ReadByte();
                    if(c<0)return;
                    request.Append((char)c);
                    int n=request.Length;
                    if(n>=4 && request[n-4]=='\r' && request[n-3]=='\n' && request[n-2]=='\r' && request[n-1]=='\n')break;
                }
                var lines=request.ToString().Split(new[]{"\r\n"},StringSplitOptions.None);
                var first=lines[0].Split(' ');
                if(first.Length!=3 || first[0]!="GET" || !Array.Exists(lines,line=>line.Equals("Host: "+Host,StringComparison.OrdinalIgnoreCase)))return;
                string path=first[1].Split('?')[0];
                if(path=="/")path="/index.html";
                byte[] body;
                bool ok=assets.TryGetValue(path,out body);
                if(!ok)body=new byte[0];
                var header=Encoding.ASCII.GetBytes("HTTP/1.1 "+(ok?"200 OK":"404 Not Found")+
                    "\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY"+
                    "\r\nContent-Type: "+Mime(path)+"\r\nContent-Length: "+body.Length+"\r\n\r\n");
                stream.Write(header,0,header.Length);
                stream.Write(body,0,body.Length);
            } catch(IOException){} catch(SocketException){}
        }
    }
    static string Browser() {
        foreach(string name in new[]{@"Google\Chrome\Application\chrome.exe",@"Microsoft\Edge\Application\msedge.exe"})
            foreach(var loc in new[]{Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.LocalApplicationData}) {
                string path=Path.Combine(Environment.GetFolderPath(loc),name);
                if(File.Exists(path))return path;
            }
        throw new FileNotFoundException("Pasang Chrome atau Microsoft Edge untuk membuka Lumi AI.");
    }
    [STAThread]
    static int Main(string[] args) {
        bool verify=args.Length==1 && args[0]=="--verify";
        try {
            using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip"))
            using(var zip=new ZipArchive(input,ZipArchiveMode.Read)) {
                foreach(var entry in zip.Entries) {
                    using(var src=entry.Open())
                    using(var dst=new MemoryStream()){
                        src.CopyTo(dst);
                        assets["/"+entry.FullName]=dst.ToArray();
                    }
                }
            }
            var server=new TcpListener(IPAddress.Loopback,Port);
            server.ExclusiveAddressUse=true;
            server.Start();
            var worker=new Thread(delegate(){
                try {
                    while(true)ThreadPool.QueueUserWorkItem(Serve,server.AcceptTcpClient());
                }catch(SocketException){}catch(ObjectDisposedException){}
            });
            worker.IsBackground=true;
            worker.Start();
            try {
                var browser=Browser();
                if(verify)Thread.Sleep(90000);
                else {
                    var profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LumiAI","Browser");
                    var options="--app=http://"+Host+"/ --user-data-dir=\""+profile+"\" --no-first-run --no-default-browser-check --disable-background-mode";
                    using(var app=Process.Start(new ProcessStartInfo(browser,options){UseShellExecute=false}))app.WaitForExit();
                }
            }finally{server.Stop();}
            return 0;
        }catch(Exception error){
            if(!verify)MessageBox.Show(error is SocketException?"Lumi sudah berjalan atau port 28765 sedang dipakai.":error.Message,"Lumi AI");
            return 1;
        }
    }
}
