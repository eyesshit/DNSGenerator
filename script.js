const startButton = document.getElementById("start");
const helloPart = document.querySelector(".container-hello");
const mainPart = document.querySelector(".main-conf");
const domainInput = document.getElementById("domain");
const nsInput = document.getElementById("ns");
const emailInput = document.getElementById("emailadmin");
const ttlInput = document.getElementById("ttl");
const hostInput = document.getElementById("hostname");
const recordTypeInput = document.getElementById("recordType");
const valuerecordInput = document.getElementById("valueRecord");
const addRecordButton = document.getElementById("add-record");
const res = document.getElementById("result");
const containerCards = document.querySelector(".container-cards");
const copyButton = document.getElementById("copy");
const ipAddrPrint = document.getElementById("ipaddr_print");
const geo_print = document.getElementById("geo_print");

startButton.addEventListener('click', () => {
  helloPart.classList.add("noactive");
  mainPart.classList.remove("noactive");
});

class Generator {
  constructor() {
    domainInput.value = "";
    nsInput.value = "";
    emailInput.value = "";
    ttlInput.value = "";
    this.zone = new Zone(() => this.updateView());
    this.records = [];
    this.cardsUI = new Cards(() => this.updateView());
    this.copyToClipboard();
    this.load();
    this.loadImage();
    this.zone.render();
    this.generate();
  }

  updateView() {
    res.innerText = this.print();
    this.cardsUI.render(this.records);
  }
  async load() {
  const ip = await APIRequest.ftchData("https://api.ipify.org?format=json");
  const geo = await APIRequest.ftchGeoData(`https://ipapi.co/${ip}/json/`);
  ipAddrPrint.innerText = ip ? `Ваш IP: ${ip}` : "Не удалось загрузить IP";
  geo_print.innerText = geo ? `Ваше местоположение: ${geo.city}, ${geo.country}` : "Не удалось загрузить информацию о местоположении";
  }
  loadImage() {
  APIRequest.ftchImage("https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY")
    .then(imageurl => {
      if (imageurl) {
        helloPart.style.backgroundImage = `url(${imageurl})`;
        helloPart.style.backgroundSize = "cover";
      }
    })
    .catch(err => {
      console.error("Ошибка при установке фона:", err);
    });
}

  copyToClipboard() {
    copyButton.addEventListener('click', () => {
      const text = res.innerText;
      navigator.clipboard.writeText(text).then(() => {
        const originalText = copyButton.innerText;
        copyButton.innerText = "Done";
        setTimeout(() => {
          copyButton.innerText = originalText;
        }, 2000);
      });
    });
  }

  getSerialNumber() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  
  return `${year}${month}${day}01`;
}

  print() {
  const recordsText = this.records.length > 0
    ? this.records.map(rec => rec.toString()).join('\n')
    : "";

  return `
${this.zone.domain} IN NS ${this.zone.ns}
${this.zone.domain} IN SOA ${this.zone.ns} ${this.zone.emailadmin} (
    ${this.getSerialNumber()} ; Serial (ГГГГММДД + ревизия)
    3600       ; Refresh
    1800       ; Retry
    604800     ; Expire
    ${this.zone.ttl}      ; Minimum TTL
)
${recordsText}`;
}

  generate() {
    [hostInput, valuerecordInput, recordTypeInput].forEach(el => {
      el.addEventListener('input', () => this.checkValidity());
    });

    addRecordButton.addEventListener('click', () => {
      const host = hostInput.value;
      const val = valuerecordInput.value;
      const temp_record = RecordFactory.createRecord(host, recordTypeInput.value, val);

      if (temp_record) {
        this.records.push(temp_record);
        this.updateView();
      }

      hostInput.value = "";
      valuerecordInput.value = "";
      this.checkValidity();
    });
  }

  checkValidity() {
    const type = recordTypeInput.value;
    const val = valuerecordInput.value;
    const errorDiv = document.getElementById("error");
    let isValid = false;
    let message = "";

    if (type === "A") {
      isValid = ARecord.isValid(val);
      message = "Некорректный IPv4 адрес (например: 192.168.1.1)";
    } else if (type === "CNAME") {
      isValid = CNAMERecord.isValid(val);
      message = "Некорректное имя домена (например: google.com)";
    }

    if (val === "") {
      addRecordButton.disabled = true;
      valuerecordInput.classList.remove("error");
      errorDiv.innerText = "";
      return;
    }

    if (isValid) {
      addRecordButton.disabled = false;
      valuerecordInput.classList.remove("error");
      errorDiv.innerText = "";
    } else {
      addRecordButton.disabled = true;
      valuerecordInput.classList.add("error");
      errorDiv.innerText = message;
      errorDiv.style.color = "red";
    }
  }
}

class Cards {
  constructor(updateCallback) {
    this.updateCallback = updateCallback;
  }

  render(records) {
    containerCards.innerHTML = "";

    records.forEach((card, index) => {
      const cardElement = document.createElement('div');
      cardElement.className = 'card';
      cardElement.innerHTML = `
        <p>Запись ${index + 1}: ${card.toString()}</p>
        <button class="delete" data-index="${index}">Удалить</button>
      `;

      cardElement.querySelector('.delete').addEventListener('click', (e) => {
        const idx = e.target.dataset.index;
        records.splice(idx, 1);
        this.updateCallback();
      });

      containerCards.appendChild(cardElement);
    });
  }
}

class RecordFactory {
  static createRecord(host, type, value) {
    switch (type) {
      case "A":
        return new ARecord(host, value);
      case "CNAME":
        return new CNAMERecord(host, value);
      default:
        throw new Error(`Unknown record type: ${type}`);
    }
  }
}

class Zone {
  constructor(updateCb) {
    this.updateCb = updateCb;
    this._domain = "";
    this._ns = "";
    this._emailadmin = "";
    this._ttl = "";
  }

  set domain(value) { this._domain = value; }
  get domain() { return this._domain; }
  set ns(value) { this._ns = value; }
  get ns() { return this._ns; }
  set emailadmin(value) { this._emailadmin = value; }
  get emailadmin() { return this._emailadmin; }
  set ttl(value) { this._ttl = value; }
  get ttl() { return this._ttl; }

  render() {
    const inputs = [domainInput, nsInput, emailInput, ttlInput];
    inputs.forEach(input => {
      input.addEventListener('input', (e) => {
        this[e.target.id] = e.target.value;
        this.updateCb();
      });
    });
  }
}

class Record {
  constructor(host, type, value) {
    this._host = host;
    this._recordType = type;
    this._valueRecord = value;
  }

  get host() { return this._host; }
  get recordType() { return this._recordType; }
  get valueRecord() { return this._valueRecord; }

  toString() {
    return `${this.host} IN ${this.recordType} ${this.valueRecord}`;
  }
}

class ARecord extends Record {
  constructor(host, valueRecord) {
    super(host, "A", valueRecord);
  }

  static isValid(value) {
    const ipv4Regex = /^(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/;
    return ipv4Regex.test(value);
  }
}

class CNAMERecord extends Record {
  constructor(host, valueRecord) {
    super(host, "CNAME", valueRecord);
  }

  static isValid(value) {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    return domainRegex.test(value);
  }
}

class APIRequest {
  static async ftchData(url) {
    try {
      const responce = await fetch(url);
      const data = await responce.json();
      return(data.ip)
    }
    catch (error) {
      console.error("Error fetching data:", error);
    }
  }
  static async ftchGeoData(url) {
    try {
      const responce = await fetch(url);
      const data = await responce.json();
      return(data);
    }
    catch (error) {
      console.error("Error fetching data:", error);
    }
  }
  static ftchImage(url) {
    return fetch(url)
      .then(responce => responce.json())
      .then(data => data.url)
      .catch(error => console.error("Error fetching image:", error));
  }
}
const app = new Generator();