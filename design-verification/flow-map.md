# Savvr / Miskino — Navigation & User Flow Map

> **Design Sync (2026-12-20):** All 47 screens and `DESIGN.md` were re-fetched fresh from Stitch project **`Savvr iOS Finance Tracker`** (`projects/10563697904196338231`). Navigation flows remain unchanged; all 47 screens were visually updated (compact scale, plain `chevron_left` back buttons, avatars removed, `rounded-card` 24px for multi-line cards).

All 47 screens from Stitch project **`Savvr iOS Finance Tracker`** (`projects/10563697904196338231`), including the 13 **Authentication** screens.
Nodes marked with `(missing in Stitch)` come from the product brief and have no dedicated Stitch screen yet.

```mermaid
flowchart TD
    %% Authentication Flow
    START(("App Launch")) --> AUTH_CHK{"Has active session or guest?"}
    AUTH_CHK -->|"Unauthenticated"| WELCOME["Auth — Welcome"]
    AUTH_CHK -->|"Guest or Logged in"| ONB_CHK{"Onboarding done?"}

    WELCOME -->|"Create account"| REG_E["Auth — Register (Empty)"]
    WELCOME -->|"I already have an account"| LOG_E["Auth — Login (Empty)"]
    WELCOME -->|"Continue without an account"| GUEST_OK["Guest Mode (local-only)"]
    GUEST_OK --> ONB_CHK

    REG_E -->|"Typing / >=8 chars"| REG_F["Auth — Register (Filled)"]
    REG_F -->|"Duplicate email"| REG_ERR["Auth — Register (Error) + Log in instead"]
    REG_ERR -->|"Log in instead"| LOG_E
    REG_F -->|"Submit"| REG_LOAD["Auth — Register (Loading)"]
    REG_LOAD -->|"Guest had data?"| MIGRATE["Guest-to-Account Prompt: Keep existing records? (missing in Stitch)"]
    REG_LOAD -->|"No guest data"| AUTH_OK["Auth — Success (You're all set)"]
    MIGRATE --> AUTH_OK

    LOG_E -->|"Returning user w/ Face ID"| LOG_FACE["Auth — Login (Face ID)"]
    LOG_E -->|"Input focused"| LOG_KB["Auth — Login (Keyboard)"]
    LOG_E -->|"Wrong credentials"| LOG_ERR["Auth — Login (Error)"]
    LOG_E -->|"Offline detected"| AUTH_OFF["Auth — Offline Banner"]
    LOG_E -->|"Forgot password?"| FORGOT["Auth — Forgot Password"]
    FORGOT -->|"Save new password"| PWD_OK["Auth — Password Updated"]
    PWD_OK -->|"Go to log in"| LOG_E
    LOG_E -->|"Success"| AUTH_OK
    LOG_FACE -->|"Face ID / Password"| AUTH_OK
    AUTH_OFF -->|"Continue without an account"| GUEST_OK

    AUTH_OK -->|"Auto 1s / Open home"| ONB_CHK

    %% Onboarding
    ONB_CHK -->|"First time"| ONB["Onboarding (3 slides in 1 HTML)"]
    ONB -->|"Skip / Get started"| SETUP["First-run setup: currency & balance (missing in Stitch)"]
    SETUP --> HOME["Home Dashboard"]
    ONB_CHK -->|"Completed"| HOME

    %% Core Tab Bar
    subgraph TAB_BAR["Persistent Bottom Tab Bar (Protected Routes)"]
        HOME["Home Dashboard"]
        HIST["Transactions History"]
        BUDG["Budget"]
        PROF["Settings & Profile (+ Account section)"]
        FAB["Central + add button"]
    end

    HOME -->|"Pie icon / Insights link"| INS["Insights"]
    BUDG -->|"Insights button"| INS
    HOME -->|"See all"| HIST
    PROF -->|"Replay intro"| ONB
    PROF -->|"Money owed"| OWED["Money Owed"]
    PROF -->|"Log out / Delete account"| WELCOME
    PROF -->|"Guest: Create account"| REG_E

    %% Details & Add Flows
    HIST -->|"Tap receipt tx"| DET_REC["Transaction Detail (Receipt)"]
    HIST -->|"Tap split tx"| DET_SPL["Transaction Detail (Split)"]
    DET_SPL -->|"Manage debts"| OWED
    FAB --> ADD_TAP["Add Transaction — Tap (Expense)"]
    ADD_TAP -->|"Voice tab"| V_IDLE["Voice (Idle)"]
    ADD_TAP -->|"Scan tab"| S_SEARCH["Scan — Camera (Searching)"]
    S_SEARCH --> S_REV["Scan — Photo Review"] --> S_PROC["Scan — Processing"] --> S_RES["Scan — Result"]
    S_RES -->|"Split this bill"| SP1["Split — Step 1..4"] --> OWED

    %% Styling
    classDef missing fill:#FEF3C7,stroke:#D97706,color:#0A0A0A,stroke-dasharray:5 5;
    classDef success fill:#DCFCE7,stroke:#15803D,color:#14532D;
    class MIGRATE,SETUP missing;
    class AUTH_OK,PWD_OK success;
```
