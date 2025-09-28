<script>
    import { onMount } from "svelte";
    import { slide,scale } from "svelte/transition"; // Import slide transition
    import ImageDisplay from "./socketImage/ImageDisplay.svelte";
    import TextDisplay from "./socketText/TextDisplay.svelte";
    import QRCode from "qrcode"; // Import qrcode library

    let localIP = "Loading..."; // Store server IP
    let ipToggle = false; // Toggle for showing/hiding IP section
    let qrCodeUrl = ""; // Store QR code data URL
    let displayMode = "image"; // Track which component to show: 'image' or 'text'
    let showControls = true; // Toggle for showing/hiding the controls panel

    onMount(async () => {
        //animate auto shrink
        setTimeout(()=>{
            showControls = false
        },1000)


      // Fetch IP from server
      try {
        const response = await fetch("/api/ip");
        const data = await response.json();
        localIP = data.localIP || "Không lấy được IP";
        // Generate QR code for http://<ip>:3000
        if (localIP !== "Không lấy được IP") {
          const url = `http://${localIP}:3000`;
          qrCodeUrl = await QRCode.toDataURL(url);
        }
      } catch (error) {
        console.error("Lỗi khi lấy IP:", error);
        localIP = "Không lấy được IP";
        qrCodeUrl = "";
      }
    });

    // Function to toggle IP display
    function toggleIPDisplay() {
      ipToggle = !ipToggle;
      showControls = false; // Hide panel after selection
    }

    // Function to toggle controls panel
    function toggleControls() {
      showControls = !showControls;
    }

    // Functions to switch between ImageDisplay and TextDisplay
    function showImageDisplay() {
      displayMode = "image";
      showControls = false; // Hide panel after selection
    }

    function showTextDisplay() {
      displayMode = "text";
      showControls = false; // Hide panel after selection
    }

    // Function to keep panel open on hover
    function keepControlsOpen() {
      showControls = true;
    }

    // Function to close panel on mouse leave
    function closeControls() {
      showControls = false;
    }
</script>

<div class="expand-button-container">
  <button
    class="expand-button"
    on:click={toggleControls}
    on:mouseenter={keepControlsOpen}
  >
    •
  </button>

  {#if showControls}
    <div
      class="controls-panel"
      transition:slide={{ duration: 300 }}
      on:mouseenter={keepControlsOpen}
      on:mouseleave={closeControls}
    >
    <button
    on:click={toggleIPDisplay}
    class:active={ipToggle}
  >
    {ipToggle ? "Hide Server Info" : "Show Server Info"}
  </button>
      <div id="containtoggle">
       
        <button
          on:click={showImageDisplay}
          class:active={displayMode === "image"}
        >
          Image Display
        </button>
        <button
          on:click={showTextDisplay}
          class:active={displayMode === "text"}
        >
          Text Display
        </button>
      </div>
    </div>
  {/if}
</div>

{#if ipToggle}
<div id = 'ipOff' on:click={toggleIPDisplay}></div>
  <div id="containerIp" class="ip-container"  transition:slide={{ duration: 500 }}>
    <p>Địa chỉ IP truy cập: <strong>http://{localIP}:3000</strong></p>
    {#if qrCodeUrl}
      <p>QR Code:</p>
      <img src={qrCodeUrl} alt="QR Code for server access" class="qr-code" transition:scale={{ duration: 500 }} />
    {:else}
      <p>Không thể tạo QR Code do lỗi IP.</p>
    {/if}
    <p class="note">Lưu ý: Kết nối vào cùng mạng Wi-Fi để truy cập.</p>
  </div>
{/if}

{#if displayMode === "image"}
  <div transition:slide={{ duration: 500 }}>
    <ImageDisplay />
  </div>
{/if}
{#if displayMode === "text"}
  <div transition:slide={{ duration: 500 }} id="textBoard">
    <TextDisplay />
  </div>
{/if}

<style>
    #ipOff{
        position: absolute;
    top: 0;
    right: 0;
    left: 0;
    bottom: 0;
    z-index: 1;
    }
  #containtoggle {
    padding: 0.5vh;
    box-shadow: rgba(0, 0, 0, 0.16) 0px 10px 36px 0px, rgba(0, 0, 0, 0.06) 0px 0px 0px 1px;
    border-radius: 1rem;
    background: transparent;
    display: flex;
    flex-direction: column;
    gap: 1vh;
  }

  #textBoard {
    position: absolute;
    bottom: 0;
    top: 0;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .expand-button-container {
    position: absolute;
    top: 0.5vh;
    left: 0.5vh;
    z-index: 10;
  }

  .expand-button {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: none;
    background-color: #007bff;
    color: #ffffff;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .expand-button:hover {
    background-color: #0056b3;
  }

  .controls-panel {
    position: absolute;
    top: 35px;
    left: 0;
    background: #ffffff80;
    padding: 5px;
    border-radius: 1.2rem;
    box-shadow: rgba(0, 0, 0, 0.35) 0px 5px 15px;
    z-index: 1000;
    width: 10rem;
    display:flex;
    flex-direction: column;
    gap:5px;
  }

  .controls-panel button {
    padding: 8px 16px;
    border-radius: 0.8rem;
    border: none;
    background-color: transparent;
    color: #606060;
    cursor: pointer;
    transition: background-color 0.2s;
    width: 100%;
    text-align: left;
  }

  .controls-panel button:hover {
    background-color: #007bff40;
  }

  .controls-panel button.active {
    background-color: #007bff;
    font-weight: bold;
    color: #f5f5f5;
  }

  .ip-container {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: #ffffff;
    padding: 20px;
    border-radius: 8px;
    box-shadow: rgba(0, 0, 0, 0.35) 0px 5px 15px;
    z-index: 1000;
    max-width: 90vw;
    text-align: center;
  }

  .ip-container p {
    margin: 10px 0;
    font-size: 16px;
  }

  .ip-container .note {
    font-style: italic;
    color: #555;
  }

  .qr-code {
    max-width: 150px;
    height: auto;
    margin: 10px auto;
    display: block;
  }

  @media (max-width: 768px) {
    .expand-button-container {
      top: 10px;
      left: 10px;
    }

    .controls-panel {
      max-width: 80vw;
    }

    .ip-container {
      padding: 15px;
      max-width: 80vw;
    }

    .qr-code {
      max-width: 120px;
    }
  }

  @media (max-width: 480px) {
    .expand-button {
      width: 25px;
      height: 25px;
      font-size: 18px;
    }

    .controls-panel {
      padding: 8px;
      max-width: 90vw;
    }

    .controls-panel button {
      padding: 6px 12px;
      font-size: 14px;
    }

    .ip-container {
      padding: 10px;
      max-width: 90vw;
    }

    .qr-code {
      max-width: 100px;
    }

    .ip-container p {
      font-size: 14px;
    }
  }
</style>