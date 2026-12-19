import json, sys, time, urllib.request, websocket
name = sys.argv[1]
pages = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'))
print(pages)
ws = websocket.create_connection([p for p in pages if p.get('type') == 'page'][0]['webSocketDebuggerUrl'])
n = 0
def ev(js):
    global n; n += 1
    ws.send(json.dumps({'id': n, 'method': 'Runtime.evaluate', 'params': {'expression': js, 'awaitPromise': True, 'returnByValue': True}}))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == n: return m
print(ev("document.title + ' | ' + document.body.innerText.slice(0,300)"))
print(ev("""(async()=>{const i=document.querySelector('input[aria-label="ابحث عن قناة"]');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,%s);i.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,1500));const b=[...document.querySelectorAll('button.channel-play')];if(!b.length)return 'no buttons';b[0].click();await new Promise(r=>setTimeout(r,4000));return 'clicked '+b[0].getAttribute('aria-label')+' | '+(document.querySelector('.player-idle')?.innerText||'no idle')})()""" % json.dumps(name)))
