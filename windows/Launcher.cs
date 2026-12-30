using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Collections.Generic;
using System.Threading;
using System.Reflection;
using System.Windows.Forms;

class Kaiyuan {
    const string Host="127.0.0.1:39761";
    static Dictionary<string,byte[]> files=new Dictionary<string,byte[]>(StringComparer.Ordinal);
    static long last=DateTime.UtcNow.Ticks;
    static string Mime(string path) {
        switch(Path.GetExtension(path).ToLowerInvariant()){
            case ".html":return "text/html; charset=utf-8";
            case ".js":return "text/javascript; charset=utf-8";
            case ".css":return "text/css; charset=utf-8";
            case ".json":return "application/json";
            case ".glb":return "model/gltf-binary";
            case ".jpg":case ".jpeg":return "image/jpeg";
            case ".webp":return "image/webp";
            case ".png":return "image/png";
            case ".svg":return "image/svg+xml";
            case ".mp3":return "audio/mpeg";
            case ".ogg":return "audio/ogg";
            case ".wav":return "audio/wav";
            case ".woff2":return "font/woff2";
            default:return "application/octet-stream";
        }
    }
    static void Serve(object state){
        using(var client=(TcpClient)state)try{
            client.ReceiveTimeout=5000;client.SendTimeout=15000;
            var stream=client.GetStream();
            var input=new StreamReader(stream,Encoding.ASCII,false,2048,true);
            string[] req=(input.ReadLine()??"").Split(' ');
            if(req.Length!=3||(req[0]!="GET"&&req[0]!="HEAD"))return;
            string line;bool ok=false;
            for(int n=0;n<100;n++){
                line=input.ReadLine();
                if(String.IsNullOrEmpty(line))break;
                if(line.Equals("Host: "+Host,StringComparison.OrdinalIgnoreCase))ok=true;
            }
            if(!ok)return;
            string path=Uri.UnescapeDataString(req[1].Split('?')[0]);
            if(path=="/")path="/index.html";
            byte[] data;
            bool found=files.TryGetValue(path,out data);
            if(found||path=="/_active")Interlocked.Exchange(ref last,DateTime.UtcNow.Ticks);
            if(!found)data=new byte[0];
            byte[] head=Encoding.ASCII.GetBytes("HTTP/1.1 "+(found?"200 OK":path=="/_active"?"204 No Content":"404 Not Found")+
                "\r\nContent-Type: "+Mime(path)+"\r\nContent-Length: "+data.Length+
                "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n");
            stream.Write(head,0,head.Length);
            if(req[0]=="GET")stream.Write(data,0,data.Length);
        }catch(Exception){}
    }
    [STAThread] static void Main(){
        var listener=new TcpListener(IPAddress.Loopback,39761);
        try{
            string browser=null;
            foreach(var root in new[]{Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)}){
                foreach(var exe in new[]{@"Microsoft\Edge\Application\msedge.exe",@"Google\Chrome\Application\chrome.exe"}){
                    var path=Path.Combine(root,exe);
                    if(File.Exists(path)){browser=path;break;}
                }
                if(browser!=null)break;
            }
            if(browser==null)throw new Exception("请先安装 Microsoft Edge 或 Google Chrome。");
            using(var zip=new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("campus.zip"),ZipArchiveMode.Read)){
                foreach(var entry in zip.Entries)using(var src=entry.Open())using(var dst=new MemoryStream()){
                    src.CopyTo(dst);files.Add("/"+entry.FullName.Replace('\\','/'),dst.ToArray());
                }
            }
            if(!files.ContainsKey("/index.html"))throw new Exception("游戏资源不完整。");
            listener.ExclusiveAddressUse=true;listener.Start(128);
            string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),@"KaiyuanGame\Browser");
            var app=Process.Start(new ProcessStartInfo(browser,"--user-data-dir=\""+profile+"\" --no-first-run --app=http://"+Host+"/?desktop=1"){UseShellExecute=false});
            while(DateTime.UtcNow.Ticks-Interlocked.Read(ref last)<TimeSpan.FromMinutes(3).Ticks){
                if(listener.Pending())ThreadPool.QueueUserWorkItem(Serve,listener.AcceptTcpClient());
                else {if(app.HasExited&&DateTime.UtcNow.Ticks-Interlocked.Read(ref last)>TimeSpan.FromSeconds(100).Ticks)break;Thread.Sleep(5);}
            }
        }catch(SocketException){MessageBox.Show("请关闭已打开的游戏窗口，等待片刻再启动。端口 39761 正在使用。","开元风云");}
        catch(Exception e){MessageBox.Show(e.Message,"开元风云");}
        finally{listener.Stop();}
    }
}
