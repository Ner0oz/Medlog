# Medlog - Senior Project

Medical interaction and vitals tracking application.

**[Try it live](https://mawid-165w.onrender.com)** together with [Mawid](https://github.com/Ner0oz/mawid-api), a clinic appointment system. As the patient you share your medicines and readings for a visit. As the doctor you open them and prescribe, with a warning when medicines may clash. No sign-up. The first visit can take a minute or two, because the free hosting sleeps when idle.

[![A patient's doses, medicines and charts in the live demo](https://raw.githubusercontent.com/Ner0oz/mawid-api/main/docs/images/health.png)](https://mawid-165w.onrender.com)

The live demo is a website that uses this project's API. The phone app below is the team's original senior project.

## 🐳 Run the API with Docker

`cd Medlog-API` then `docker compose up --build`. No Supabase or DrugBank needed. See [docs/local-setup.md](docs/local-setup.md) for the demo accounts, settings and tests.

## 🚀 Quick Start Guide (How to Run)

To run the project, you need two terminals open (one for the Backend, one for the Frontend).

### 1️⃣ Start the Backend (.NET)

1.  Open a terminal in VS Code.
    
2.  Navigate to the API project folder:
    
    ```
    cd Medlog-API/src/Medlog.Api
    
    ```
    
3.  Run the server:
    
    ```
    dotnet run
    
    ```
    
    _Wait until you see: `▶ 9. Run`_
    

### 2️⃣ Start the Frontend (Mobile App)

1.  Open a **new** terminal (or split the current one).
    
2.  Navigate to the mobile app folder:
    
    ```
    cd Medlog
    
    ```
    
3.  Start the Expo server (clearing cache):
    
    ```
    npx expo start -c
    
    ```
    
4.  Scan the QR code with your **Camera** app on your phone.
    
    -   Note: You need to have `Expo Go` app on your phone in order to open our app.
    

## ⚙️ Configuration (Important!)

If the mobile app cannot connect to the backend (Network Error):

1.  **Find your Computer IP:**
    
    -   Windows: Run `ipconfig` in a terminal.
        
    -   Mac: Run `ifconfig`.
        
    -   Look for your IPv4 address (e.g., `192.168.1.15`).
        
2.  **Update the IP in the code:**
    
    -   Open `Medlog/services/api.js`.
        
    -   Update `DEFAULT_DEV` with your IP:
        
        ```
        const DEFAULT_DEV = "[http://192.168.1.15:5033](http://192.168.1.15:5033)"; // <-- Put your IP here
        
        ```
        

## 🛠 First Time Setup

If you just cloned this repository for the first time, run these commands once before starting:

**Backend Setup:**

```
cd Medlog-API
dotnet restore

```

_Note: You need the .NET 10 SDK and a few settings, listed in [docs/local-setup.md](docs/local-setup.md)._

**Frontend Setup:**

```
cd Medlog
npm install

```

## 📁 Project Structure

-   **Medlog-API/**: The Backend code (.NET 10)
    
    -   `src/Medlog.Api`: Controllers and endpoints.
        
    -   `src/Medlog.Infrastructure`: Database and Services logic.
        
-   **Medlog/**: The Frontend code (React Native / Expo)
    
    -   `screens/`: The UI screens.
        
    -   `services/`: API calls and logic.
