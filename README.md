# SafePulse

SafePulse is a self-contained hackathon prototype for an AI-powered smart accident emergency response system.

## What Is Included

- Live driving monitor with simulated accelerometer, gyroscope, GPS, and speed-change readings
- AI crash detection and severity classification demo
- Emergency alert center with SMS, WhatsApp, auto-call, and hospital alert states
- Smart hospital routing with bed availability, ETA, trauma capability, and match score
- Crowdsourced witness verification workflow
- Insurance report preview and downloadable report
- Admin and hospital coordination dashboard

## How To Run

Open `index.html` in a browser, or run the included static server from this folder:

```powershell
node server.mjs
```

Then visit:

```text
http://localhost:5173
```

## Demo Flow

1. Click **Simulate crash**.
2. Review the accident alert and outgoing emergency message.
3. Open **Hospitals** and notify the selected hospital.
4. Open **Witness Verify** and confirm the accident.
5. Open **Insurance** and download the generated report.

This prototype uses mock data only. Production integration would connect mobile sensors, Firebase or Node.js APIs, Google Maps, Twilio, WhatsApp Business API, FCM, hospital databases, and a TensorFlow Lite crash detection model.
