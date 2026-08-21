import streamlit as st
import streamlit.components.v1 as components
import os

# Page configuration
st.set_page_config(
    page_title="RTL Generator & AI Simulator",
    layout="wide",
    initial_sidebar_state="collapsed"
)

# Hide Streamlit's default header and footer to make it look like a pure web app
hide_st_style = """
            <style>
            #MainMenu {visibility: hidden;}
            footer {visibility: hidden;}
            header {visibility: hidden;}
            /* Remove padding from the main block to allow edge-to-edge component */
            .block-container {
                padding-top: 0rem;
                padding-bottom: 0rem;
                padding-left: 0rem;
                padding-right: 0rem;
                max-width: 100%;
            }
            </style>
            """
st.markdown(hide_st_style, unsafe_allow_html=True)

def read_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        return f.read()

try:
    # Read the raw static files
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    html_content = read_file(os.path.join(base_dir, 'index.html'))
    css_content = read_file(os.path.join(base_dir, 'style.css'))
    js_content = read_file(os.path.join(base_dir, 'app.js'))

    # Inject CSS and JS directly into the HTML to bypass external path loading issues in Streamlit iFrames
    # 1. Replace CSS link with inline <style>
    html_content = html_content.replace(
        '<link rel="stylesheet" href="style.css">', 
        f'<style>\n{css_content}\n</style>'
    )
    
    # 2. Replace JS script with inline <script>
    html_content = html_content.replace(
        '<script src="app.js"></script>', 
        f'<script>\n{js_content}\n</script>'
    )

    # Render the combined HTML using Streamlit Components
    # Setting height large enough to avoid double scrollbars
    components.html(html_content, height=1000, scrolling=True)

except Exception as e:
    st.error(f"Failed to load static files: {e}")
