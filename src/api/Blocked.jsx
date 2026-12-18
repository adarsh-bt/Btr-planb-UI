
import React from "react";
import "./Blocked.css";

const Blocked = () => {
    return (
        <div className="blocked-page">
            <div className="blocked-card">

                <div className="blocked-icon">
                    <span>!</span>
                </div>

                <h1>Unsupported Application</h1>

                <p>
                    Unsupported application. AIDEA must be opened
                    in Microsoft Edge, Chrome or Firefox. It looks
                    like you are using a third-party tool that
                    embeds this site.
                </p>

                <p>
                    Do not enter your login details there.
                    Third-party tools can capture your session
                    and put your account and data at risk.
                    Please close it and open AIDEA in your
                    normal browser.
                </p>

                <button
                    onClick={() => {
                        window.location.replace("/");
                    }}
                >
                    Open AIDEA
                </button>

                <div className="blocked-footer">
                    AIDEA – EARAS Security Protection
                </div>

            </div>
        </div>
    );
};

export default Blocked;
