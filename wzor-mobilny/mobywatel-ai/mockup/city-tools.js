(() => {
  const {towns, cases, samples, history} = window.cityCatalog;
  function open(kind, plate = '', initialCase = '') {
    const panel = document.createElement('dialog');
    panel.className = 'city-tool';
    panel.setAttribute('aria-label', {parking:'Parking miejski',queue:'Kolejki w urzędzie',photo:'Zdjęcie paszportowe'}[kind]);
    panel.innerHTML = '<header><h2></h2><button type="button" aria-label="Zamknij">×</button></header><main></main>';
    document.body.append(panel);
    panel.querySelector('h2').textContent = panel.getAttribute('aria-label');
    panel.querySelector('button').onclick = () => panel.close();
    const body = panel.querySelector('main');
    function add(tag,text,parent=body) {
      const node=document.createElement(tag);
      if (text) node.textContent=text;
      parent.append(node);
      return node;
    }
    function select(title,choices) {
      const label=add('label',title);
      const field=add('select','',label);
      choices.forEach(choice => field.add(new Option(choice)));
      return field;
    }
    let photoUrl;
    if (kind === 'photo') {
      const file=add('input','',add('label','Wybierz zdjęcie do samooceny'));
      file.type='file'; file.accept='image/*';
      const frame=add('div'); frame.className='photo-frame'; frame.hidden=true;
      const image=add('img','',frame); image.alt='Podgląd zdjęcia z obrysem twarzy';
      const controls=add('fieldset'); controls.disabled=true;
      const ranges=['Powiększenie','Położenie w poziomie','Położenie w pionie'].map((title,i) => {
        const range=add('input','',add('label',title,controls));
        range.type='range'; range.min=i?'0':'100'; range.max=i?'100':'200'; range.value=i?'50':'100'; return range;
      });
      function position() { image.style.objectPosition=ranges[1].value+'% '+ranges[2].value+'%'; image.style.transformOrigin=image.style.objectPosition; image.style.transform='scale('+ranges[0].value/100+')'; }
      ranges.forEach(r=>r.oninput=position);
      const checks=['Twarz jest na wprost i mieści się w obrysie','Tło jest jasne i jednolite','Twarz jest równomiernie oświetlona'].map(title=>{
        const label=add('label',title,controls); const check=document.createElement('input'); check.type='checkbox'; label.prepend(check); return check;
      });
      const result=add('p'); result.setAttribute('role','status');
      controls.onchange=()=>{result.textContent=checks.every(c=>c.checked)?'Samoocena zakończona. O przyjęciu zdjęcia decyduje urząd.':'';};
      file.onchange=()=>{
        URL.revokeObjectURL(photoUrl); controls.disabled=true; frame.hidden=true; result.textContent='';
        checks.forEach(c=>c.checked=false); ranges.forEach((r,i)=>r.value=i?'50':'100'); position();
        if (!file.files.length) return;
        photoUrl=URL.createObjectURL(file.files[0]);
        image.onload=()=>{controls.disabled=false; frame.hidden=false;};
        image.onerror=()=>{result.textContent='Nie można odczytać zdjęcia. Wybierz inny plik.';};
        image.src=photoUrl;
      };
    } else {
      const parking=kind==='parking';
      const city=select('Miasto',towns.map(t=>t.name));
      const geo=add('button','Użyj mojej lokalizacji');
      const status=add('small'); status.setAttribute('role','status');
      let registration, zone, duration, service;
      if (parking) {
        registration=add('input','',add('label','Numer rejestracyjny')); registration.value=plate; registration.maxLength=16;
        zone=select('Strefa płatnego parkowania',[]);
        duration=add('input','',add('label','Czas postoju w minutach'));
        duration.type='number'; duration.min='1'; duration.step='1'; duration.required=true;
        duration.inputMode='numeric'; duration.value='30';
      } else {
        service=select('Co chcesz załatwić?',[]);
        service.add(new Option('Wybierz czynność',''));
        for (const [title, entries] of Object.entries(window.cityCatalog.queueGroups)) {
          const group=document.createElement('optgroup');
          group.label=title;
          for (const [id,label] of Object.entries(entries)) group.append(new Option(label,id));
          service.append(group);
        }
        service.value=initialCase;
      }
      const info=add('output'); const confirm=parking?add('button','Zapłać'):null;
      const office = parking ? null : select('Placówka',[]);
      const refresh = parking ? null : add('button','Odśwież dane miasta');
      const note = add('small');
      note.className='queue-source';
      const parkingLink=parking ? add('a','',note) : null;
      if (parkingLink) { parkingLink.target='_blank'; parkingLink.rel='noopener noreferrer'; }
      else body.insertBefore(office.parentElement,info);
      let revision=0, lastCase='', offices=[], locationHint;
      async function warsaw(ticket) {
        const id=service.value;
        const path='/warszawa/kolejki/'+id;
        async function rows(url) {
          const response=await fetch(url,{cache:'no-store'});
          if (!response.ok) throw Error();
          return response.json();
        }
        info.textContent='Pobieram dane z Warszawy…';
        try {
          if (lastCase!==id) {
            lastCase=''; office.replaceChildren(); office.disabled=true;
            const units=await rows(path);
            if (ticket!==revision) return;
            offices=units;
            office.replaceChildren(...units.map(u=>new Option(u.name,String(u.categoryId))));
            lastCase=id; office.disabled=!units.length;
          }
          if (locationHint && offices.length) {
            const c=locationHint;
            const distance=u=>Math.hypot(u.latitude-c.latitude,(u.longitude-c.longitude)*Math.cos(c.latitude*Math.PI/180));
            const near=offices.filter(u=>u.latitude && u.longitude).sort((a,b)=>distance(a)-distance(b))[0];
            if (near) office.value=String(near.categoryId);
            locationHint=null;
          }
          if (!office.value) {info.textContent='Brak placówki dla tej sprawy.';return;}
          const queues=await rows(path+'/'+office.value);
          if(ticket!==revision) return;
          info.textContent=queues.length ? queues.map(q=>[
            q.queueName,'Osoby w kolejce: '+(q.waitingCount ?? 'brak danych'),
            'Stanowiska: '+(q.stationsCount ?? 'brak danych'),'Aktualizacja miasta: '+(q.updateDate || 'brak danych')
          ].join('\n')).join('\n\n') : 'Brak odczytu dla tej placówki.';
        } catch {
          if(ticket===revision) info.textContent='Brak połączenia z systemem miasta. Spróbuj odświeżyć dane.';
        }
      }
      if(refresh) refresh.onclick=()=>render();
      function render() {
        const town=towns[city.selectedIndex];
        revision++;
        if (!parking) {
          const live=town.name==='Warszawa';
          office.parentElement.hidden=!live || !service.value; refresh.hidden=!live || !service.value;
          if (!service.value) { note.textContent=''; info.textContent='Wybierz czynność, aby znaleźć właściwą kolejkę.'; return; }
          note.textContent=live ? 'Źródło: system kolejkowy m.st. Warszawy. Miasto podaje liczbę osób i stanowisk. Brak pomiaru czasu obsługi i oczekiwania w minutach.' : 'Dane poglądowe · brak odczytu na żywo';
          if(live) {warsaw(revision);return;}
        }
        if (parking) {
          parkingLink.href=town.parkingSource;
          parkingLink.textContent='Zasady parkowania · '+town.name;
          if (zone.dataset.city !== town.name) {
            zone.replaceChildren(...town.zones.map(name => new Option(name)));
            zone.dataset.city=town.name;
            zone.disabled=town.zones.length===1;
          }
          const minutes=duration.valueAsNumber;
          const until=new Date(Date.now()+minutes*60000);
          if (!duration.validity.valid || !Number.isFinite(until.getTime())) {
            info.textContent='Wpisz czas postoju w pełnych minutach, co najmniej 1.';
            confirm.disabled=true;
            return;
          }
          const cost=town.rates[zone.selectedIndex]*minutes/60;
          const end=until.toLocaleString('pl-PL',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});
          info.textContent=[registration.value.trim() || 'Wpisz tablice',town.name+' · '+zone.value,minutes+' min · do '+end,'Koszt: '+cost.toFixed(2).replace('.',',')+' zł'].join('\n');
          confirm.disabled=!registration.value.trim();
        } else {
          const i=['7535525','7535578'].indexOf(service.value);
          if(i<0) { info.textContent='Brak danych dla tej czynności w wybranym mieście.';return; }
          const mean=a=>Math.round(a.reduce((sum,n)=>sum+n,0)/a.length);
          const avg=mean(samples[i]);
          info.textContent=[town.name+' · Punkt obsługi '+(i+1),service.selectedOptions[0].text,'Oczekiwanie: ok. '+town.waiting[i]*avg+' min','Średnia obsługa: '+avg+' min','Historia oczekiwania (dni robocze):',...history[i].map((n,j)=>['8–10','10–12','12–14'][j]+'   '+n+' min')].join('\n');
        }
      }
      body.oninput=()=>{status.textContent='';render();};
      geo.onclick=()=>{
        if (!navigator.geolocation) {status.textContent='Wybierz miasto ręcznie.';return;}
        status.textContent='Szukam najbliższego punktu…';
        navigator.geolocation.getCurrentPosition(({coords})=>{
          const dist=t=>Math.hypot((t.lat-coords.latitude)*111,(t.lon-coords.longitude)*111*Math.cos(coords.latitude*Math.PI/180));
          const nearest=towns.reduce((a,b)=>dist(a)<dist(b)?a:b);
          if(dist(nearest)>30){status.textContent='Brak pobliskiego punktu w katalogu. Wybierz miasto ręcznie.';return;}
          locationHint=nearest.name==="Warszawa" ? coords : null; city.value=nearest.name; render(); status.textContent='Najbliższe miasto z katalogu: '+nearest.name+'. Sprawdź wybór.';
        },()=>status.textContent='Lokalizacja niedostępna. Wybierz miasto ręcznie.',{timeout:8000});
      };
      if(confirm) confirm.onclick=()=>{render();status.textContent='Płatność za parking to propozycja usługi. Nie pobrano opłaty.';confirm.disabled=true;};
      render();
    }
    panel.onclose=()=>{if(photoUrl) URL.revokeObjectURL(photoUrl);panel.remove();};
    panel.showModal();
  }
  window.openCityTool=open;
})();