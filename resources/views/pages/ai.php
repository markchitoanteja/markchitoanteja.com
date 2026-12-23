<?php
// MARKOS AI Assistant
// This file is loaded as an AJAX page fragment.
?>

<section class="ai-page" data-no-markos-branding>

    <!-- TOP HEADER -->
    <header class="ai-topbar">
        <div class="ai-brand">
            <div class="ai-brand-icon">
                <i class="fa-solid fa-microchip"></i>
            </div>

            <div>
                <span class="ai-eyebrow">MARK<span class="ai-brand-os">OS</span> / INTELLIGENCE</span>
                <h1>Personal AI Assistant</h1>
                <p>Your interactive guide to my portfolio.</p>
            </div>
        </div>

        <div class="ai-system-status">
            <span class="ai-status-light"></span>
            <span>PORTFOLIO ASSISTANT</span>
        </div>
    </header>

    <!-- MAIN CONTENT -->
    <div class="ai-workspace">

        <!-- LEFT INFORMATION PANEL -->
        <aside class="ai-sidebar">
            <div class="ai-profile-card">
                <div class="ai-orb">
                    <div class="ai-orb-inner">
                        <i class="fa-solid fa-brain"></i>
                    </div>
                </div>

                <span class="ai-profile-label">AI PERSONALITY</span>
                <h2>MARK<span class="ai-brand-os">OS</span> AI</h2>
                <p>
                    An assistant integrated into Mark's portfolio that
                    answers questions using documented profile, skill,
                    and project information.
                </p>

                <div class="ai-profile-divider"></div>

                <div class="ai-capability">
                    <i class="fa-solid fa-user-tie"></i>
                    <span>Personal Profile</span>
                </div>

                <div class="ai-capability">
                    <i class="fa-solid fa-code"></i>
                    <span>Skills & Projects</span>
                </div>
            </div>

            <section class="ai-telemetry" id="aiTelemetryPanel" aria-label="AI inference telemetry">
                <div class="ai-telemetry-heading">
                    <span><i class="fa-solid fa-wave-square"></i> INFERENCE TELEMETRY</span>
                    <span class="ai-telemetry-status">
                        <span class="ai-telemetry-status-dot"></span>
                        <span data-telemetry-status>INITIALIZING</span>
                    </span>
                </div>
                <div class="ai-telemetry-grid">
                    <div class="ai-telemetry-metric"><span>Provider</span><strong data-telemetry-value="provider">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Model</span><strong data-telemetry-value="model">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Elapsed Time</span><strong data-telemetry-value="elapsed_ms">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Input Tokens</span><strong data-telemetry-value="input_tokens">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Output Tokens</span><strong data-telemetry-value="output_tokens">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Total Tokens</span><strong data-telemetry-value="total_tokens">N/A</strong></div>
                    <div class="ai-telemetry-metric ai-telemetry-throughput">
                        <span>Throughput</span>
                        <strong data-telemetry-value="throughput_tps">N/A</strong>
                        <small data-telemetry-throughput-label></small>
                    </div>
                    <div class="ai-telemetry-metric"><span>Temperature</span><strong data-telemetry-value="temperature">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Context Window</span><strong data-telemetry-value="context_window">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Output Limit</span><strong data-telemetry-value="output_limit_tokens">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Model Load Time</span><strong data-telemetry-value="model_load_ms">N/A</strong></div>
                    <div class="ai-telemetry-metric"><span>Prompt Evaluation</span><strong data-telemetry-value="prompt_eval_time_ms">N/A</strong></div>
                    <!-- <div class="ai-telemetry-metric"><span>Generation Time</span><strong data-telemetry-value="generation_time_ms">N/A</strong></div> -->
                </div>
            </section>

            <!-- <div class="ai-sidebar-note">
                <i class="fa-solid fa-circle-info"></i>
                <div>
                    <strong>ABOUT THIS ASSISTANT</strong>
                    <p>
                        This version uses a local demonstration
                        knowledge base. An AI API is not yet connected.
                    </p>
                </div>
            </div> -->
        </aside>

        <!-- CHAT PANEL -->
        <main class="ai-chat-panel">

            <div class="ai-chat-topbar">
                <div class="ai-chat-heading">
                    <div class="ai-chat-icon">
                        <i class="fa-solid fa-robot"></i>
                    </div>

                    <div>
                        <strong>MARK<span class="ai-brand-os">OS</span> Assistant</strong>
                        <span>
                            <span class="ai-online-dot"></span>
                            Ready to respond
                        </span>
                    </div>
                </div>

                <div class="ai-chat-actions">
                    <span class="ai-session-label">
                        SESSION ACTIVE
                    </span>

                    <button type="button" id="aiClearChat" title="Clear conversation" aria-label="Clear conversation">
                        <i class="fa-solid fa-rotate-left"></i>
                    </button>
                </div>
            </div>


            <!-- CHAT MESSAGES -->
            <div class="ai-messages" id="aiPlaygroundMessages" aria-live="polite" aria-label="Chat conversation">

                <!-- INITIAL WELCOME MESSAGE -->
                <div class="ai-welcome-state">

                    <div class="ai-welcome-orb">
                        <div class="ai-welcome-orb-inner">
                            <i class="fa-solid fa-robot"></i>
                        </div>
                        <span class="ai-welcome-orb-ring"></span>
                        <span class="ai-welcome-orb-ring ring-two"></span>
                    </div>

                    <div class="ai-welcome-status">
                        <span class="ai-welcome-status-dot"></span>
                        MARKOS INTELLIGENCE SYSTEM
                    </div>

                    <h2>How can I help you today?</h2>

                    <p>
                        I'm <strong>MARKOS AI</strong>, the assistant integrated
                        into Mark's portfolio. Ask about documented background,
                        education, technical work, and projects. I will identify
                        details that require verification instead of guessing.
                    </p>

                    <div class="ai-welcome-divider">
                        <span></span>
                        <i class="fa-solid fa-terminal"></i>
                        <span></span>
                    </div>

                    <div class="ai-welcome-hint">
                        <i class="fa-regular fa-lightbulb"></i>
                        <span>Choose a suggested prompt or type your own question below.</span>
                    </div>

                </div>

                <!-- MESSAGES WILL BE APPENDED HERE BY JAVASCRIPT -->

            </div>

            <!-- SUGGESTED PROMPTS -->
            <div class="ai-prompt-area">

                <div class="ai-prompt-heading">
                    <span>QUICK PROMPTS</span>
                    <span>SELECT A QUESTION</span>
                </div>

                <div class="ai-prompt-list">

                    <button type="button" data-ai-prompt="Tell me about Mark Chito Anteja.">
                        <i class="fa-solid fa-user"></i>
                        About Mark
                    </button>

                    <button type="button" data-ai-prompt="What did Mark study and what qualifications are documented?">
                        <i class="fa-solid fa-graduation-cap"></i>
                        Education & Qualifications
                    </button>

                    <button type="button" data-ai-prompt="What technical skills and tools does Mark use?">
                        <i class="fa-solid fa-code"></i>
                        Skills & Tools
                    </button>

                    <button type="button" data-ai-prompt="What is Mark’s professional experience?">
                        <i class="fa-solid fa-briefcase"></i>
                        Professional Experience
                    </button>

                    <button type="button" data-ai-prompt="What projects has Mark worked on?">
                        <i class="fa-solid fa-folder-open"></i>
                        Software Projects
                    </button>

                    <button type="button" data-ai-prompt="What AI projects has Mark worked on?">
                        <i class="fa-solid fa-brain"></i>
                        AI Projects
                    </button>

                    <button type="button" data-ai-prompt="What services does Kuya Mark Wifi offer?">
                        <i class="fa-solid fa-wifi"></i>
                        Kuya Mark Wi-Fi Services
                    </button>

                    <button type="button" data-ai-prompt="Can you install internet in Oras?">
                        <i class="fa-solid fa-location-dot"></i>
                        Coverage & Installation
                    </button>

                    <button type="button" data-ai-prompt="What internet plans and prices are listed?">
                        <i class="fa-solid fa-tags"></i>
                        Plans & Pricing
                    </button>

                    <button type="button" data-ai-prompt="How do I contact Kuya Mark Wifi?">
                        <i class="fa-solid fa-envelope"></i>
                        Contact
                    </button>

                </div>

            </div>

            <!-- MESSAGE COMPOSER -->
            <form class="ai-composer" id="aiPlaygroundForm" autocomplete="off">

                <div class="ai-composer-input">
                    <i class="fa-solid fa-terminal"></i>

                    <input type="text" id="aiPlaygroundInput" name="message" placeholder="Ask MARKOS AI something..." maxlength="1000" autocomplete="off" aria-label="Type your message" required />

                    <span class="ai-input-indicator"></span>
                </div>

                <button type="submit" id="aiSendButton" aria-label="Send message" title="Send message">
                    <i class="fa-solid fa-paper-plane"></i>
                </button>

            </form>

            <footer class="ai-chat-footer">
                <span>
                    <i class="fa-solid fa-shield-halved"></i>
                    MARKOS PERSONAL ASSISTANT
                </span>

                <span>DOCUMENTED PROFILE KNOWLEDGE</span>
            </footer>

        </main>

    </div>

</section>