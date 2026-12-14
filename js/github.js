/* GitHub API: menü verisini okuma ve tek bir commit ile yayınlama */
window.GH = (function () {
  "use strict";

  var API = "https://api.github.com";

  function Client(owner, repo, token) {
    this.owner = owner;
    this.repo = repo;
    this.token = token;
    this.branch = null;
  }

  Client.prototype.req = function (method, path, body, accept) {
    var headers = {
      Authorization: "Bearer " + this.token,
      Accept: accept || "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (body) headers["Content-Type"] = "application/json";
    return fetch(API + path, {
      method: method, headers: headers, cache: "no-store",
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (r.ok) return accept && accept.indexOf("raw") !== -1 ? r.text() : r.json();
      return r.json().catch(function () { return {}; }).then(function (j) {
        var msg = j.message || ("HTTP " + r.status);
        if (r.status === 401) msg = "Erişim anahtarı geçersiz ya da süresi dolmuş.";
        else if (r.status === 403) msg = "Bu anahtarın depoya yazma izni yok (Contents: Read and write gerekli). " + (j.message || "");
        else if (r.status === 404) msg = "Depo ya da dosya bulunamadı. Kullanıcı adı, depo adı ve anahtarın depo erişimini kontrol edin.";
        var err = new Error(msg); err.status = r.status; throw err;
      });
    });
  };

  Client.prototype.base = function () { return "/repos/" + this.owner + "/" + this.repo; };

  /* Depoya erişimi ve yazma iznini doğrular */
  Client.prototype.connect = function () {
    var self = this;
    return this.req("GET", this.base()).then(function (r) {
      if (!r.permissions || !r.permissions.push) {
        throw new Error("Bu anahtarın depoya yazma izni yok. Token oluştururken Contents iznini \"Read and write\" yapın.");
      }
      self.branch = r.default_branch;
      return r;
    });
  };

  /* Dosyanın en güncel hâlini (önbelleksiz) metin olarak okur */
  Client.prototype.readText = function (path) {
    return this.req("GET", this.base() + "/contents/" + encodeURI(path) + "?ref=" + encodeURIComponent(this.branch) + "&t=" + Date.now(),
      null, "application/vnd.github.raw+json");
  };

  /*
   * Tüm değişiklikleri tek commit olarak gönderir.
   * files:   [{ path, content, encoding: "utf-8" | "base64" }]
   * deletes: [path, ...]
   */
  Client.prototype.commit = function (message, files, deletes) {
    var self = this, b = this.base(), headSha;
    return this.req("GET", b + "/git/ref/heads/" + encodeURIComponent(this.branch))
      .then(function (ref) {
        headSha = ref.object.sha;
        return self.req("GET", b + "/git/commits/" + headSha);
      })
      .then(function (headCommit) {
        return Promise.all(files.map(function (f) {
          return self.req("POST", b + "/git/blobs", { content: f.content, encoding: f.encoding || "utf-8" })
            .then(function (blob) { return { path: f.path, mode: "100644", type: "blob", sha: blob.sha }; });
        })).then(function (entries) {
          (deletes || []).forEach(function (p) {
            entries.push({ path: p, mode: "100644", type: "blob", sha: null });
          });
          return self.req("POST", b + "/git/trees", { base_tree: headCommit.tree.sha, tree: entries });
        });
      })
      .then(function (tree) {
        return self.req("POST", b + "/git/commits", { message: message, tree: tree.sha, parents: [headSha] });
      })
      .then(function (c) {
        return self.req("PATCH", b + "/git/refs/heads/" + encodeURIComponent(self.branch), { sha: c.sha });
      });
  };

  /* Silinecek dosyalardan depoda gerçekten var olanları ayıklar */
  Client.prototype.existing = function (paths) {
    var self = this;
    return Promise.all(paths.map(function (p) {
      return self.req("GET", self.base() + "/contents/" + encodeURI(p) + "?ref=" + encodeURIComponent(self.branch))
        .then(function () { return p; }, function () { return null; });
    })).then(function (r) { return r.filter(Boolean); });
  };

  return { Client: Client };
})();
