# 💰 AI-Powered Expense Tracker with GUI
![Python](https://img.shields.io/badge/Python-3.x-blue?style=for-the-badge&logo=python)
![SQLite](https://img.shields.io/badge/SQLite-Database-lightgrey?style=for-the-badge&logo=sqlite)
![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-AI%20Model-orange?style=for-the-badge&logo=scikitlearn)

An intelligent desktop application designed to help users track, manage, and forecast their spending behavior. This project combines a **Tkinter-based GUI** with **Machine Learning** to provide actionable financial insights.

---

## 🌟 Key Features

*   **⚡ Effortless Tracking:** Add, edit, and delete expenses with a user-friendly interface.
*   **🤖 AI Forecasting:** Uses a `RandomForestRegressor` to predict future spending based on historical trends.
*   **📊 Dynamic Visualizations:** Generates category-wise bar charts using `Matplotlib` to visualize your financial habits.
*   **🗂️ Categorized Logging:** Organize spending into Food, Fuel, Stationery, Bills, EMIs, Entertainment, and more.
*   **🗣️ Natural Language Summary:** Converts transaction data into human-readable sentences for quick review.
*   **💾 Local Persistence:** Powered by `SQLite3` for secure, local data storage without needing an internet connection.

---

## 🛠️ Technologies Used

| Component | Technology |
| :--- | :--- |
| **Language** | Python 3.x |
| **Frontend/GUI** | Tkinter, Tkcalendar |
| **Backend** | SQLite3 |
| **Data Processing** | Pandas, NumPy |
| **Visualization** | Matplotlib |
| **Machine Learning** | Scikit-Learn (Random Forest Regressor) |

---

## 🚀 Getting Started

### Prerequisites
Ensure you have Python installed on your system. You will need the following libraries:

```bash
pip install tkcalendar pandas matplotlib scikit-learn
