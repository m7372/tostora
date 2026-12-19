import json, sys, time, urllib.request, websocket
name = sys.argv[1]
page = None
for _ in range(10):
    try:
        pages = [p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9222/json')) if p.get('type') == 'page']
        if pages: page = pages[0]; break
    except Exception as e: print('wait', e)
    time.sleep(2)
print(page)
ws = websocket.create_connection(page['webSocketDebuggerUrl'])
n = 0
def ev(js):
    global n; n += 1
    ws.send(json.dumps({'id': n, 'method': 'Runtime.evaluate', 'params': {'expression': js, 'awaitPromise': True, 'returnByValue': True}}))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == n: return m
print(ev("document.title + ' | ' + document.body.innerText.slice(0,300)"))
print(ev("""new Promise(function(done){var i=document.querySelector('input[aria-label="ابحث عن قناة"]');if(!i){done('no input');return;}var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,%s);i.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(function(){var b=document.querySelectorAll('button.channel-play');if(!b.length){done('no buttons');return;}b[0].click();setTimeout(function(){var idle=document.querySelector('.player-idle');done('clicked '+b[0].getAttribute('aria-label')+' | '+(idle?idle.innerText:'no idle'));},4000);},1500);})""" % json.dumps(name)))
