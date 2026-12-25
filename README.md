# Medlog - Senior Project

Medical interaction and vitals tracking application.

**[Try the phone app in your browser](https://mawid-medlog-app.onrender.com)**, in Arabic. No sign-up, and everyone in it is made up.

**[Try it in a clinic visit](https://mawid-165w.onrender.com)**, together with [Mawid](https://github.com/Ner0oz/mawid-api), a clinic appointment system. As the patient you share your medicines and readings for a visit. As the doctor you open them and prescribe, with a warning when medicines may clash. No sign-up. The first visit to either can take a minute or two, because the free hosting sleeps when idle.

[![A patient's doses, medicines and charts in the live demo](https://raw.githubusercontent.com/Ner0oz/mawid-api/main/docs/images/health.png)](https://mawid-165w.onrender.com)

The clinic visit is a website that uses this project's API. The phone app below is the team's original senior project.

## 🐳 Run the API with Docker

`cd Medlog-API` then `docker compose up --build`. No Supabase or DrugBank needed. See [docs/local-setup.md](docs/local-setup.md) for the demo accounts, settings and tests.

## 📱 The phone app

[Open it in your browser](https://mawid-medlog-app.onrender.com), or run it yourself as described below.

| Today's doses, for you or a relative | Blood pressure over a week | Medicines that may clash |
| --- | --- | --- |
| <img src="docs/images/app-home.jpg" width="250" alt="Home page with today's doses, one marked as taken"> | <img src="docs/images/app-blood-pressure.jpg" width="250" alt="Chart of a week of blood pressure readings"> | <img src="docs/images/app-interactions.jpg" width="250" alt="Warnings for warfarin with aspirin and with paracetamol"> |

The pictures show the app in a browser with made-up demo data.

### Run it

You need [Node.js](https://nodejs.org) 22 and the API running as above.

```
cd Medlog
npm ci
npm start
```

Scan the QR code with Expo Go, or press `w` to open it in a browser. [Medlog/README.md](Medlog/README.md) has the demo accounts, how a phone reaches the API, and where things are in the code.

## 📁 Project Structure

-   **Medlog-API/**: The Backend code (.NET 10)
    
    -   `src/Medlog.Api`: Controllers and endpoints.
        
    -   `src/Medlog.Infrastructure`: Database and Services logic.
        
-   **Medlog/**: The Frontend code (React Native / Expo)
    
    -   `screens/`: The UI screens.
        
    -   `services/`: API calls and logic.
