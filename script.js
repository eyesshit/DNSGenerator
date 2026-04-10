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



startButton.addEventListener('click', ()=>{
    helloPart.classList.add("noactive");
    mainPart.classList.remove("noactive");
})

// ... твои переменные (startButton, domainInput и т.д.) остаются

class Generator {
    constructor() {
        domainInput.value = "";
        nsInput.value = "";
        emailInput.value = "";
        ttlInput.value = "";
        this.zone = new Zone(() => this.updateView());
        this.records = []; // Исправили название (было record)
        this.zone.render();
        this.generate();
        
    }

    updateView() {
        res.innerText = this.print();
    }

    print() {
        // Безопасная проверка: если записей нет, выводим пустую строку
        const recordsText = this.records
            ? this.records.map(rec => rec.toString()).join('\n')
            : "";

        return `
${this.zone.domain} IN NS ${this.zone.ns}
${this.zone.domain} IN SOA ${this.zone.ns} ${this.zone.emailadmin} (
    2024060601 ; Serial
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
            let temp_record = null;
            const host = hostInput.value;
            const val = valuerecordInput.value;

            temp_record = RecordFactory.createRecord(host, recordTypeInput.value, val);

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
    let isValid = false;
    let message = "";
    let errorDiv = document.getElementById("error");

    if (type === "A") {
        isValid = ARecord.isValid(val);
        message = "Некорректный IPv4 адрес (например: 192.168.1.277)";
    } else if (type === "CNAME") {
        isValid = CNAMERecord.isValid(val);
        message = "Некорректное имя домена (например: google.com)";
    }

    if (val === "") {
        addRecordButton.disabled = true;
        valuerecordInput.classList.remove("error");
        errorDiv.innerText = ""; // Очищаем текст
        return;
    }

    if (isValid) {
        addRecordButton.disabled = false;
        valuerecordInput.classList.remove("error");
        errorDiv.innerText = ""; // Очищаем ошибку, если всё ок
    } else {
        addRecordButton.disabled = true;
        valuerecordInput.classList.add("error");
        errorDiv.innerText = message; // Выводим текст ошибки
        errorDiv.style.color = "red";  // На всякий случай добавим цвет через JS
    }
}
}

class RecordFactory {
    static createRecord(host, type, value) {
        switch(type) {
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
    constructor(updateCb) { // Теперь принимаем callback
        this.updateCb = updateCb;
        this._domain = "";
        this._ns = "";
        this._emailadmin = ""; // Совпадаем с id="emailadmin"
        this._ttl = "";
    }

    // Сеттеры и геттеры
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
                this.updateCb(); // Вызываем callback вместо updateView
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
        // Валидацию лучше вызывать отдельно, если нужно
    }

    // Статический метод: можно вызвать, не создавая объект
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

// Запуск
const app = new Generator();