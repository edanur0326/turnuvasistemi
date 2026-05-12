// --- 1. CONFIG VE BAŞLATMA ---
const firebaseConfig = {
    apiKey: "AIzaSyCD_gNbpPgQXcPg2u9m7FH7LSy7oNbx4Vo",
    authDomain: "turnuvasistemi-e9f15.firebaseapp.com",
    projectId: "turnuvasistemi-e9f15",
    storageBucket: "turnuvasistemi-e9f15.firebasestorage.app",
    messagingSenderId: "190176676057",
    appId: "1:190176676057:web:3e9ef736fd998363cd16c8",
    measurementId: "G-MCXYF2RXWL"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// Veri Listeleri
const cities = ["Adana", "Adıyaman", "Afyon", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars", "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir", "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat", "Zonguldak", "Aksaray", "Bayburt", "Karaman", "Kırıkkale", "Batman", "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük", "Kilis", "Osmaniye", "Düzce"];

const defaultTeams = [
    { name: "Adana Demir", city: "Adana" }, { name: "Adanaspor", city: "Adana" },
    { name: "Ankara Kartalları", city: "Ankara" }, { name: "Gençlerbirliği", city: "Ankara" },
    { name: "İstanbul Yıldızları", city: "İstanbul" }, { name: "Galatasaray", city: "İstanbul" },
    { name: "Beşiktaş", city: "İstanbul" }, { name: "Fenerbahçe", city: "İstanbul" },
    { name: "Şanlıurfa Gençlik", city: "Şanlıurfa" }, { name: "Urfa Gücü", city: "Şanlıurfa" },
    { name: "Karaköprü Belediye", city: "Şanlıurfa" }, { name: "Bursa Spor", city: "Bursa" },
    { name: "Trabzon Fırtınası", city: "Trabzon" }, { name: "Göztepe", city: "İzmir" }
];

// --- 2. SAYFA BAŞLATICI (TEK BİR TANE OLMALI) ---
document.addEventListener('DOMContentLoaded', async () => {
    // Takım sayfası
    if (document.getElementById('teamForm')) {
        fillCities();
        fillTeamSuggestions();
        renderTeams();
        document.getElementById('teamForm').onsubmit = handleTeamSubmit;
    }
    // Fikstür sayfası
    if (document.getElementById('fixtureDisplay')) {
        renderFixture();
        const genBtn = document.getElementById('generateBtn');
        const clearBtn = document.getElementById('clearBtn'); 
        if (genBtn) genBtn.onclick = generateFixture;
        if (clearBtn) clearBtn.onclick = clearFixture;
    }
    // Puan tablosu
    if (document.getElementById('standingsBody')) calculateAndRenderStandings();
    
    // Özet (Ana Sayfa)
    if (document.getElementById('summaryContent')) updateHomeSummary();

    // İstatistik sayfası kontrolü
    if (document.getElementById('topScorerTeam')) {
        updateStatistics();
    }
});

// --- 3. YARDIMCI FONKSİYONLAR ---
function fillCities() {
    const select = document.getElementById('teamCity');
    if (!select) return;
    cities.sort((a,b) => a.localeCompare(b, 'tr')).forEach(c => {
        let opt = document.createElement('option');
        opt.value = c; opt.text = c;
        select.appendChild(opt);
    });
}

function fillTeamSuggestions(selectedCity = "") {
    const list = document.getElementById('teamList');
    if (!list) return;
    list.innerHTML = "";
    const filtered = selectedCity ? defaultTeams.filter(t => t.city === selectedCity) : defaultTeams;
    filtered.sort((a,b) => a.name.localeCompare(b.name, 'tr')).forEach(t => {
        let opt = document.createElement('option');
        opt.value = t.name;
        list.appendChild(opt);
    });
}

async function handleTeamSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('teamName').value;
    const city = document.getElementById('teamCity').value;
    try {
        await db.collection('teams').add({
            name: name, city: city,
            color: document.getElementById('teamColor').value,
            color2: document.getElementById('teamColor2').value,
            avatar: name.substring(0, 2).toUpperCase(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        e.target.reset();
        renderTeams(); 
    } catch (error) { console.error("Hata:", error); }
}

async function renderTeams(filterCity = "") {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    let query = db.collection('teams');
    if (filterCity) query = query.where("city", "==", filterCity);
    else query = query.orderBy('createdAt', 'desc');

    const snap = await query.get();
    grid.innerHTML = snap.docs.map(doc => {
        const t = doc.data();
        return `<div class="team-card" style="border-top:8px solid ${t.color}">
            <div class="team-avatar" style="background:linear-gradient(135deg,${t.color},${t.color2})">${t.avatar}</div>
            <h3>${t.name}</h3><p>${t.city}</p>
            <button onclick="deleteTeam('${doc.id}')" style="background:#e74c3c;color:white;border:none;cursor:pointer;padding:5px;border-radius:4px;">Sil</button>
        </div>`;
    }).join('');
}

window.deleteTeam = async (id) => {
    if(confirm('Silinsin mi?')) { await db.collection('teams').doc(id).delete(); renderTeams(); }
};

// --- 4. FİKSTÜR VE SKOR SİSTEMİ ---
const getRandomScore = () => Math.floor(Math.random() * 5); 
const getRandomTime = () => ["19:00", "20:00", "21:00", "21:45"][Math.floor(Math.random() * 4)];

async function generateFixture() {
    const snap = await db.collection('teams').get();
    let teams = snap.docs.map(d => ({ id: d.id, name: d.data().name }));
    if (teams.length < 2) return alert("En az 2 takım lazım!");

    const old = await db.collection('matches').get();
    const batch = db.batch();
    old.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();

    teams.sort(() => Math.random() - 0.5);
    if (teams.length % 2 !== 0) teams.push({ id: null, name: 'BAY' });

    const n = teams.length;
    for (let i = 0; i < n - 1; i++) {
        let matches = [];
        for (let j = 0; j < n / 2; j++) {
            const h = teams[j], a = teams[n - 1 - j];
            if (h.id && a.id) {
                matches.push({ 
                    h: h.name, a: a.name, 
                    s: `${getRandomScore()} : ${getRandomScore()}`, 
                    time: getRandomTime() 
                });
            }
        }
        await db.collection('matches').add({ week: i + 1, matches });
        teams.splice(1, 0, teams.pop());
    }
    renderFixture();
}

async function renderFixture() {
    const div = document.getElementById('fixtureDisplay');
    if (!div) return;
    const snap = await db.collection('matches').orderBy('week').get();
    
    if(snap.empty) {
        div.innerHTML = "<p style='text-align:center;'>Henüz fikstür oluşturulmadı.</p>";
        return;
    }

    div.innerHTML = snap.docs.map(doc => {
        const w = doc.data();
        return `<div class="card">
            <h4>${w.week}. Hafta</h4>
            ${w.matches.map(m => `
                <div style="display:flex; justify-content:space-between; align-items:center; margin:10px 0;">
                    <span style="flex:1; text-align:right;">${m.h}</span>
                    <div style="text-align:center; min-width:80px;">
                        <small style="color:gray;">${m.time || '20:00'}</small>
                        <div>${m.s || '0 : 0'}</div>
                    </div>
                    <span style="flex:1; text-align:left;">${m.a}</span>
                </div>`).join('')}
        </div>`;
    }).join('');
}

async function clearFixture() {
    if (confirm("Fikstür silinsin mi?")) {
        const snap = await db.collection('matches').get();
        const batch = db.batch();
        snap.docs.forEach(d => batch.delete(d.ref));
        await batch.commit();
        renderFixture();
    }
}

// --- 5. PUAN DURUMU ---
async function calculateAndRenderStandings() {
    const tSnap = await db.collection('teams').get();
    const mSnap = await db.collection('matches').get();
    const stats = {};
    tSnap.docs.forEach(d => { stats[d.data().name] = { o:0, g:0, b:0, m:0, ag:0, yg:0, p:0 }; });

    mSnap.docs.forEach(d => {
        const data = d.data();
        if(data.matches) {
            data.matches.forEach(m => {
                const s = m.s.split(':').map(x => parseInt(x.trim()));
                if (!isNaN(s[0]) && !isNaN(s[1])) {
                    if(!stats[m.h] || !stats[m.a]) return;
                    stats[m.h].o++; stats[m.a].o++;
                    stats[m.h].ag += s[0]; stats[m.h].yg += s[1];
                    stats[m.a].ag += s[1]; stats[m.a].yg += s[0];
                    if (s[0] > s[1]) { stats[m.h].g++; stats[m.h].p += 3; stats[m.a].m++; }
                    else if (s[0] < s[1]) { stats[m.a].g++; stats[m.a].p += 3; stats[m.h].m++; }
                    else { stats[m.h].b++; stats[m.h].p += 1; stats[m.a].b++; stats[m.a].p += 1; }
                }
            });
        }
    });

    const sorted = Object.keys(stats).map(n => ({ n, ...stats[n] })).sort((a,b) => b.p - a.p);
    const body = document.getElementById('standingsBody');
    if (body) body.innerHTML = sorted.map((t, i) => `
        <tr><td>${i+1}</td><td>${t.n}</td><td>${t.o}</td><td>${t.g}</td><td>${t.b}</td><td>${t.m}</td><td>${t.ag}</td><td>${t.yg}</td><td>${t.ag-t.yg}</td><td>${t.p}</td></tr>
    `).join('');
}

// --- 6. ÖZET VE İSTATİSTİKLER ---
async function updateHomeSummary() {
    const t = await db.collection('teams').get();
    const m = await db.collection('matches').get();
    let p = 0; 
    m.docs.forEach(d => { if(d.data().matches) p += d.data().matches.length; });
    const s = document.getElementById('summaryContent');
    if(s) s.innerHTML = `<div>👥 Takım: ${t.size}</div><div>⚽ Toplam Maç: ${p}</div>`;
}

async function updateStatistics() {
    const tSnap = await db.collection('teams').get();
    const mSnap = await db.collection('matches').get();
    
    if (tSnap.empty || mSnap.empty) {
        if(document.getElementById('winRatesList')) document.getElementById('winRatesList').innerText = "Henüz veri yok.";
        return;
    }

    const stats = {};
    tSnap.docs.forEach(d => { 
        stats[d.data().name] = { g: 0, b: 0, m: 0, ag: 0, yg: 0, o: 0 }; 
    });

    mSnap.docs.forEach(d => {
        d.data().matches.forEach(m => {
            const s = m.s.split(':').map(x => parseInt(x.trim()));
            if (!isNaN(s[0]) && !isNaN(s[1])) {
                if(!stats[m.h] || !stats[m.a]) return;
                stats[m.h].o++; stats[m.a].o++;
                stats[m.h].ag += s[0]; stats[m.h].yg += s[1];
                stats[m.a].ag += s[1]; stats[m.a].yg += s[0];
                if (s[0] > s[1]) stats[m.h].g++;
                else if (s[1] > s[0]) stats[m.a].g++;
            }
        });
    });

    const teamList = Object.keys(stats).map(name => ({ name, ...stats[name] }));

    // 1. En Çok Gol Atan
    const topScorer = [...teamList].sort((a, b) => b.ag - a.ag)[0];
    document.getElementById('topScorerTeam').innerText = `${topScorer.name} (${topScorer.ag} Gol)`;

    // 2. En İyi Savunma
    const bestDefense = [...teamList].sort((a, b) => a.yg - b.yg)[0];
    document.getElementById('bestDefenseTeam').innerText = `${bestDefense.name} (${bestDefense.yg} Yenen Gol)`;

    // 3. Kazanma Oranları
    const winRatesHTML = teamList.slice(0, 5).map(t => {
        const rate = t.o > 0 ? ((t.g / t.o) * 100).toFixed(1) : 0;
        return `<div style="margin:5px 0;">${t.name}: %${rate}</div>`;
    }).join('');
    document.getElementById('winRatesList').innerHTML = winRatesHTML;

    // 4. Gol Krallığı
    const players = ["Ahmet", "Mehmet", "Can", "Burak", "Samet", "Ege"];
    const topPlayersHTML = teamList.slice(0, 3).map(t => {
        const pName = players[Math.floor(Math.random() * players.length)];
        return `<div style="margin:5px 0;">${pName} (${t.name}): ${Math.floor(t.ag / 2)} Gol</div>`;
    }).join('');
    document.getElementById('topPlayersList').innerHTML = topPlayersHTML;
}