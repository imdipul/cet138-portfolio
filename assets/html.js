// HTML workshop form and export interactions.
(() => {
  "use strict";
  const byId = id => document.getElementById("hw-" + id);
  const form = byId("form");
  const ticket = byId("ticket");
  const name = byId("name");
  const email = byId("email");
  const session = byId("session");
  const downloads = byId("downloads").querySelectorAll("button");
  const schemes = {
    Cobalt: ["#101e75", "#1747c5"],
    Pine: ["#003d43", "#00675c"],
    Plum: ["#42134b", "#792662"]
  };
  let ready = false;
  let lastDetails = "";
  const say = message => { byId("status").textContent = message; };

  function workshop() {
    const row = document.getElementById(session.value);
    const [start, end] = [...row.querySelectorAll("time")].map(time => time.dateTime);
    return {row, start, end, title:row.querySelector("th").textContent};
  }
  function colour() {
    return schemes[form.elements.colour.value];
  }
  function reference() {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const suffix = Array.from(bytes, n => n.toString(16).padStart(2,"0")).join("");
    const code = "DEMO-" + suffix.toUpperCase();
    byId("reference").textContent = code;
    const target = byId("qr");
    target.replaceChildren();
    if (window.QRCode) {
      new QRCode(target, {
        text:code, width:210, height:210, colorDark:"#11203b",
        correctLevel:QRCode.CorrectLevel.M
      });
      const image = target.querySelector("img");
      if (image) image.alt = "";
    }
  }
  function update() {
    const {row, start, end, title} = workshop();
    const [deep, tone] = colour();
    ticket.style.setProperty("--hw-deep",deep);
    ticket.style.setProperty("--hw-tone",tone);
    byId("holder").textContent = name.value.trim() || "Your name";
    byId("workshop").textContent = title;
    byId("time").textContent = start + "–" + end + " GMT";
    byId("schedule").querySelector("[aria-current]")?.removeAttribute("aria-current");
    row.setAttribute("aria-current","true");
    const signature = JSON.stringify([name.value,email.value,session.value]);
    if (signature !== lastDetails) {
      if (ready) say("Details changed. Create the updated pass to export it.");
      ready = false;
      downloads.forEach(button => button.disabled = true);
      lastDetails = signature;
    }
  }
  function feedback(input) {
    const error = input.validity.valid ? "" : input === name
      ? "Enter a name containing at least one visible character."
      : "Use an address such as alex@example.com.";
    if (error) input.setAttribute("aria-invalid","true");
    else input.removeAttribute("aria-invalid");
    document.getElementById(input.id + "-error").textContent = error;
  }
  for (const input of [name,email]) {
    input.addEventListener("invalid", () => feedback(input));
    input.addEventListener("blur", () => feedback(input));
    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) feedback(input);
    });
  }
  form.addEventListener("input",update);
  form.addEventListener("change",update);
  byId("fill").addEventListener("click", () => {
    name.value = "Alex Morgan";
    email.value = "alex@example.com";
    [name,email].forEach(feedback);
    update();
    say(ready ? "Your pass is ready." : "Sample details filled. Select Create pass to continue.");
  });
  form.addEventListener("reset", () => {
    queueMicrotask(() => {
      for (const input of [name,email]) {
        input.removeAttribute("aria-invalid");
        document.getElementById(input.id + "-error").textContent = "";
      }
      update();
      reference();
      say("Create a pass to unlock downloads and printing.");
    });
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    update();
    if (!ready) reference();
    ready = true;
    downloads.forEach(button => button.disabled = false);
    say(byId("qr").children.length
      ? "Your pass is ready. The QR code contains only the sample reference."
      : "Your pass is ready. The reference is shown in plain text.");
    byId("png").focus({preventScroll:true});
    byId("status").scrollIntoView({block:"nearest"});
  });

  function save(blob, filename) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  byId("calendar").addEventListener("click", () => {
    const {title,start,end} = workshop();
    const day = byId("date").dateTime.replaceAll("-","");
    const stamp = new Date().toISOString().replace(/[-:]/g,"").slice(0,15) + "Z";
    const utc = time => day + "T" + time.replace(":","") + "00Z";
    const lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dipul Poudel//Campus workshop//EN",
      "BEGIN:VEVENT", "UID:" + byId("reference").textContent + "@workshop.invalid",
      "DTSTAMP:" + stamp, "DTSTART:" + utc(start), "DTEND:" + utc(end),
      "SUMMARY:Sample workshop - " + title, "LOCATION:St Peter’s Library\\, Sunderland",
      "DESCRIPTION:Fictional event for a portfolio demonstration.",
      "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", ""
    ];
    save(new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}),"sample-workshop.ics");
    say("Calendar file prepared for the sample workshop.");
  });
  byId("print").addEventListener("click", () => {
    document.body.classList.add("hw-printing");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("hw-printing"));

  function waves() {
    const pen = byId("lines").getContext("2d");
    pen.lineWidth = 2;
    for (let i=0; i<42; i++) {
      pen.strokeStyle = "rgba(190,242,255," + (0.09+i*0.009) + ")";
      pen.beginPath();
      pen.moveTo(450 + i*18,-50);
      pen.bezierCurveTo(650 + i*13,440,1060 + i*4,-210,1380,90 + i*13);
      pen.stroke();
    }
  }
  function png() {
    const paper = document.createElement("canvas");
    paper.width = 1320;
    paper.height = 1420;
    const pen = paper.getContext("2d");
    const [deep,tone] = colour();
    const ink = "#11203b", muted = "#53617d";
    const gradient = pen.createLinearGradient(0,0,1320,480);
    gradient.addColorStop(0,deep);
    gradient.addColorStop(1,tone);
    pen.fillStyle = "white";
    pen.fillRect(0,0,paper.width,paper.height);
    pen.fillStyle = gradient;
    pen.fillRect(0,0,1320,480);
    pen.drawImage(byId("lines"),0,0);

    function text(content,x,y,size,fill=ink,width=1150) {
      pen.font = '700 ' + size + 'px "DM Sans", sans-serif';
      pen.fillStyle = fill;
      pen.fillText(content,x,y,width);
    }
    pen.fillStyle = "white";
    pen.save();
    pen.translate(119,109);
    for (let i=0; i<4; i++) {
      pen.rotate(Math.PI / 2);
      pen.beginPath();
      pen.moveTo(0,0);
      pen.quadraticCurveTo(0,36,36,36);
      pen.quadraticCurveTo(36,0,0,0);
      pen.fill();
    }
    pen.restore();
    text("Sunderland",180,127,53,"white");
    text("CAMPUS WORKSHOP",86,270,36,"white");
    text(byId("workshop").textContent,82,386,96,"white");

    const fields = ticket.querySelectorAll("dd");
    text("ATTENDEE",86,582,34,muted);
    text(fields[0].textContent,86,660,64);
    text("DATE",86,760,34,muted);
    text(fields[1].textContent,86,826,49);
    text("SESSION",594,760,34,muted);
    text(fields[2].textContent,594,826,49);
    text("VENUE",86,926,34,muted);
    text(fields[3].textContent,86,992,49);
    pen.strokeStyle = "#d7ddea";
    pen.lineWidth = 6;
    pen.setLineDash([24,18]);
    pen.beginPath();
    pen.moveTo(86,1060);
    pen.lineTo(1234,1060);
    pen.stroke();
    pen.globalCompositeOperation = "destination-out";
    for (const x of [0,1320]) {
      pen.beginPath();
      pen.arc(x,1060,39,0,2*Math.PI);
      pen.fill();
    }
    pen.globalCompositeOperation = "source-over";
    text("SAMPLE PASS",86,1172,34,tone);
    text(byId("reference").textContent,86,1249,54);
    text("No admission",86,1320,38,muted);
    const qr = byId("qr").querySelector("canvas");
    if (qr) pen.drawImage(qr,1010,1135,210,210);
    paper.toBlob(blob => {
      if (!blob) return say("Image export failed. Try Print to save a PDF.");
      save(blob,"sample-workshop.png");
      say("PNG prepared. The sample pass excludes your email address.");
    },"image/png");
  }
  byId("png").addEventListener("click",png);

  const guides = [
    ["form","form","The submit event runs only after the browser accepts the required fields. Try an empty name or an incomplete email."],
    ["label","form label","The for attribute matches the input ID. Select the label to focus its field."],
    ["input","email","The email type checks syntax, while required rejects an empty value. Neither checks that a mailbox exists."],
    ["fieldset","colours","The legend names this radio group. The shared name makes the three choices mutually exclusive."],
    ["article","ticket","The pass can stand on its own. Its heading gives the article an accessible name."],
    ["time","date","The displayed date is easy to read. The datetime attribute supplies the precise date used in the calendar export."],
    ["figure","figure","The campus photograph and its attribution travel together in a figure with a figcaption."],
    ["table","schedule","A caption identifies the schedule. Column and row headers connect each time to its workshop."],
    ["th","structure th","Row scope makes this workshop title a header for both times in the same row."],
    ["details","inspector","The summary toggles this section through built-in browser behaviour. Press Enter or Space while it has focus."]
  ];
  let selected;
  function inspect(button,element,note) {
    for (const tag of byId("tags").children) {
      tag.setAttribute("aria-pressed",String(tag === button));
    }
    selected?.classList.remove("hw-target");
    selected = element;
    const preview = element.cloneNode(false);
    if (element.matches("label,th,time")) preview.textContent = element.textContent;
    const html = preview.outerHTML;
    byId("snippet").textContent = element.matches("label,th,time,input")
      ? html : html.replace("></",">…</");
    byId("note").textContent = note;
  }
  for (const [tag,selector,note] of guides) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "<" + tag + ">";
    const element = document.querySelector("#hw-" + selector);
    button.addEventListener("click", () => inspect(button,element,note));
    byId("tags").append(button);
    if (!selected) inspect(button,element,note);
  }
  byId("locate").addEventListener("click", () => {
    selected.classList.add("hw-target");
    selected.scrollIntoView({block:"center"});
    const target = selected;
    setTimeout(() => target.classList.remove("hw-target"),3500);
  });

  waves();
  reference();
  update();
  byId("submit").disabled = false;
})();
