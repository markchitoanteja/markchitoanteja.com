<?php
declare(strict_types=1);

$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
if (!in_array($remoteAddress, ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    ?>
    <!doctype html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <meta name="robots" content="noindex, nofollow">
      <title>Builder unavailable online | MARKOS</title>
      <style>
        :root {
          color-scheme: dark;
          font-family: system-ui, sans-serif;
          background: #030712;
          color: #edf3ff;
        }

        body {
          min-height: 100vh;
          margin: 0;
          display: grid;
          place-items: center;
          padding: 24px;
          box-sizing: border-box;
        }

        main {
          width: min(100%, 520px);
          padding: 32px;
          border: 1px solid rgba(114, 150, 255, .24);
          border-radius: 14px;
          background: #0a1222;
          text-align: center;
        }

        p {
          color: #9aabc9;
          line-height: 1.7;
        }

        a {
          display: inline-block;
          margin-top: 12px;
          padding: 11px 16px;
          border-radius: 7px;
          background: #57dfff;
          color: #030712;
          font-weight: 700;
          text-decoration: none;
        }
      </style>
    </head>
    <body>
      <main>
        <h1>Deployment Builder unavailable online</h1>
        <p>
          The MARKOS Deployment Builder is only available from a local
          development environment. It cannot be used on the hosted website.
        </p>
        <a href="../">Return to MARKOS</a>
      </main>
    </body>
    </html>
    <?php
    exit;
}

require_once __DIR__ . '/builder.php';

if (($_GET['action'] ?? '') === 'build') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    try {
        $result = markosBuilderRun();
        echo json_encode([
            'success' => true,
            'build' => $result['build'],
            'package' => basename($result['path']),
        ], JSON_UNESCAPED_SLASHES);
    } catch (Throwable $exception) {
        http_response_code(422);
        echo json_encode([
            'success' => false,
            'error' => $exception->getMessage(),
        ], JSON_UNESCAPED_SLASHES);
    }
    exit;
}

$favicon = '../public/favicon.ico';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MARKOS Deployment Builder</title>
  <link rel="icon" href="<?= htmlspecialchars($favicon, ENT_QUOTES, 'UTF-8') ?>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root{--bg:#030712;--panel:rgba(8,15,31,.88);--panel-2:rgba(13,23,45,.72);--line:rgba(114,150,255,.18);--text:#edf3ff;--muted:#9aabc9;--cyan:#57dfff;--green:#63f5bd;--amber:#ffd166;--red:#ff6b7a;--font:'Space Grotesk',sans-serif;--mono:'DM Mono',monospace}
    *{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font);min-height:100vh;background-image:linear-gradient(rgba(56,189,248,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,.03) 1px,transparent 1px);background-size:35px 35px}
    body:after{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 15% 10%,rgba(87,223,255,.09),transparent 30%),radial-gradient(circle at 90% 80%,rgba(99,102,241,.12),transparent 34%)}
    .shell{position:relative;z-index:1;width:min(1180px,calc(100% - 32px));margin:0 auto;padding:34px 0 48px}
    .topbar{display:flex;align-items:center;justify-content:space-between;border:1px solid var(--line);background:rgba(3,7,18,.82);padding:14px 18px;border-radius:12px}
    .brand{display:flex;align-items:center;gap:12px}.brand img{width:38px;height:38px}.brand strong{letter-spacing:.12em}.brand span{display:block;color:var(--muted);font:12px var(--mono);margin-top:3px}.brand strong .markos-os{display:inline;color:#57dfff;font:inherit;margin:0;text-shadow:0 0 18px rgba(87,223,255,.28)}
    .loopback{color:var(--green);font:12px var(--mono);border:1px solid rgba(99,245,189,.25);border-radius:999px;padding:7px 10px}
    .hero{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(260px,.75fr);gap:18px;margin-top:18px}
    .card{border:1px solid var(--line);background:var(--panel);border-radius:14px;padding:22px;box-shadow:0 18px 60px rgba(0,0,0,.25)} h1{font-size:clamp(28px,5vw,48px);letter-spacing:-.04em;margin:8px 0 12px}.eyebrow{color:var(--cyan);font:12px var(--mono);letter-spacing:.16em}.intro{color:var(--muted);line-height:1.65;max-width:720px}
    .status-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.metric{padding:14px;border:1px solid var(--line);background:var(--panel-2);border-radius:10px}.metric span{display:block;color:var(--muted);font:11px var(--mono);text-transform:uppercase}.metric strong{display:block;margin-top:7px;font-size:18px}
    .section-title{display:flex;align-items:center;justify-content:space-between;margin:22px 0 10px}.section-title h2{font-size:16px;margin:0}.section-title span{color:var(--muted);font:11px var(--mono)}
    .checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.check{display:flex;justify-content:space-between;gap:12px;padding:13px 14px;border:1px solid var(--line);background:rgba(13,23,45,.55);border-radius:9px;font-size:14px}.pill{font:11px var(--mono);color:var(--muted)}
    .actions{display:flex;align-items:center;gap:12px;margin-top:18px}.primary{border:1px solid rgba(87,223,255,.5);background:linear-gradient(135deg,rgba(87,223,255,.18),rgba(99,102,241,.22));color:white;border-radius:9px;padding:13px 18px;font:600 14px var(--font);cursor:pointer}.primary:disabled{opacity:.55;cursor:wait}.primary:hover:not(:disabled){box-shadow:0 0 22px rgba(87,223,255,.18)}
    #console{margin-top:18px;border:1px solid var(--line);background:#02050d;border-radius:10px;padding:14px;font:12px/1.7 var(--mono);min-height:96px;color:var(--muted);white-space:pre-wrap}.ok{color:var(--green)}.warn{color:var(--amber)}.error{color:var(--red)}
    .package{margin-top:12px;color:var(--green);font:12px var(--mono);overflow-wrap:anywhere}
    @media(max-width:800px){.hero{grid-template-columns:1fr}.checks{grid-template-columns:1fr}.topbar{align-items:flex-start}.loopback{display:none}}
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand"><img src="<?= htmlspecialchars($favicon, ENT_QUOTES, 'UTF-8') ?>" alt="MARKOS"><div><strong>MARK<span class="markos-os">OS</span></strong><span>LOCAL DEPLOYMENT CONTROL</span></div></div>
      <div class="loopback">● LOOPBACK SECURE</div>
    </header>
    <main class="hero">
      <section class="card">
        <div class="eyebrow">SYSTEM / PACKAGE GENERATOR</div>
        <h1>Deployment Builder</h1>
        <p class="intro">Generate a production-only MARKOS package from the local environment. Credentials are serialized into protected server configuration; secrets and development tooling are not packaged.</p>
        <div class="actions"><button class="primary" id="buildButton" type="button">Generate deployment package</button></div>
        <div id="console">[READY] Awaiting build request.</div>
        <div class="package" id="package"></div>
      </section>
      <aside class="card">
        <div class="eyebrow">PACKAGE PROFILE</div>
        <div class="status-grid" style="margin-top:14px">
          <div class="metric"><span>Target</span><strong>Production</strong></div>
          <div class="metric"><span>Transport</span><strong>ZIP Archive</strong></div>
          <div class="metric"><span>Configuration</span><strong>Protected PHP</strong></div>
          <div class="metric"><span>Access</span><strong>Loopback</strong></div>
        </div>
      </aside>
    </main>
    <section>
      <div class="section-title"><h2>Pre-build validation</h2><span>NON-SENDING SMTP / GROQ TESTS</span></div>
      <div class="checks">
        <div class="check"><span>Environment detected</span><span class="pill">.ENV</span></div>
        <div class="check"><span>Production configuration</span><span class="pill">GENERATED</span></div>
        <div class="check"><span>SMTP connection & authentication</span><span class="pill">TESTED</span></div>
        <div class="check"><span>Groq authentication & completion</span><span class="pill">TESTED</span></div>
        <div class="check"><span>Production-only file allowlist</span><span class="pill">ENFORCED</span></div>
        <div class="check"><span>Sensitive files</span><span class="pill">EXCLUDED</span></div>
      </div>
    </section>
  </div>
  <script>
    const button=document.getElementById('buildButton');
    const consoleElement=document.getElementById('console');
    const packageElement=document.getElementById('package');
    button.addEventListener('click',async()=>{
      button.disabled=true;
      packageElement.textContent='';
      consoleElement.textContent='[INFO] Generating protected production configuration...\n[INFO] Running SMTP and Groq validation...\n[INFO] Packaging production allowlist...';
      try{
        const response=await fetch('?action=build',{headers:{'Accept':'application/json'}});
        const data=await response.json();
        if(!response.ok||!data.success) throw new Error(data.error||'Build failed.');
        consoleElement.innerHTML='<span class="ok">[PASSED] Production validation complete.\n[PASSED] Deployment package created.\n[PASSED] Build '+String(data.build).padStart(4,'0')+'.</span>';
        packageElement.textContent='PACKAGE / deployment-builder/storage/builds/'+data.package;
      }catch(error){
        consoleElement.innerHTML='<span class="error">[FAILED] '+String(error.message).replace(/[<>&]/g,ch=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[ch]))+'</span>';
      }finally{button.disabled=false;}
    });
  </script>
</body>
</html>
