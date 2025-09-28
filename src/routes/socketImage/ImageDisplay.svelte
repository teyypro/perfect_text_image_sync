
<script>
  import { imageSocket as socket } from "../../lib/realtime";
  import { onMount } from "svelte";
  import { imagedata } from "../../lib/store.js";
  import * as clipboard from "clipboard-polyfill";
  import { get } from "svelte/store";
  import {slide,scale } from 'svelte/transition'
  let selectedImages = new Set();
  const localMap = new Map();
  let showSidebar = false;
  let lastSelected = null;
  let multiSelectMode = false;
  let dropZoneActive = false;
  let copiedStates = {}; // Track copy state per image ID

  onMount(() => {
    socket.emit("request-initial-images");

    socket.on("image-added", ({ id, name, type, data }) => {
      if (!localMap.has(id)) {
        const blob = new Blob([data], { type });
        const url = URL.createObjectURL(blob);
        localMap.set(id, url);
        imagedata.update(arr => {
          if (!arr.some(item => item.id === id)) {
            return [...arr, { id, url, name, type, size: data.byteLength }];
          }
          return arr;
        });
      }
    });

    socket.on("image-deleted", id => {
      const url = localMap.get(id);
      if (url) URL.revokeObjectURL(url);
      localMap.delete(id);
      selectedImages.delete(id);
      imagedata.update(arr => arr.filter(img => img.id !== id));
      if (selectedImages.size === 0) showSidebar = false;
      delete copiedStates[id]; // Remove copy state on delete
    });

    return () => {
      socket.off("image-added");
      socket.off("image-deleted");
    };
  });

  async function onFilesSelected(files) {
    for (const file of files) {
      try {
        const buffer = await file.arrayBuffer();
        socket.emit("new-image", {
          name: file.name,
          type: file.type,
          data: buffer
        });
      } catch (error) {
        console.error("Error processing image:", error);
      }
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    dropZoneActive = true;
  }

  function handleDragLeave(event) {
    event.preventDefault();
    dropZoneActive = false;
  }

  function handleDrop(event) {
    event.preventDefault();
    dropZoneActive = false;
    const files = event.dataTransfer.files;
    if (files.length) {
      onFilesSelected(files);
    }
  }

  function toggleMultiSelect() {
    multiSelectMode = !multiSelectMode;
  }

  function selectImage(id, event) {
    const allIds = get(imagedata).map(img => img.id);

    if (multiSelectMode) {
      selectedImages.has(id)
        ? selectedImages.delete(id)
        : selectedImages.add(id);
    } else if (event.shiftKey && lastSelected !== null) {
      const start = allIds.indexOf(lastSelected);
      const end = allIds.indexOf(id);
      const [min, max] = start < end ? [start, end] : [end, start];
      for (let i = min; i <= max; i++) {
        selectedImages.add(allIds[i]);
      }
    } else if (event.ctrlKey) {
      selectedImages.has(id)
        ? selectedImages.delete(id)
        : selectedImages.add(id);
    } else {
      selectedImages.clear();
      selectedImages.add(id);
    }

    lastSelected = id;
    selectedImages = new Set(selectedImages);
    showSidebar = selectedImages.size > 0;
  }

  async function copyImage(id) {
    try {
      const allImages = get(imagedata);
      const img = allImages.find(i => i.id === id);
      if (img) {
        const response = await fetch(img.url);
        const blob = await response.blob();
        await clipboard.write([new clipboard.ClipboardItem({ [blob.type]: blob })]);
        copiedStates[id] = true; // Set to "Copied"
        copiedStates = { ...copiedStates }; // Trigger reactivity
        setTimeout(() => {
          copiedStates[id] = false;
          copiedStates = { ...copiedStates }; // Revert to "Copy"
        }, 2000);
        alert("Image copied to clipboard!");
      }
    } catch (err) {
      console.error("Clipboard error:", err);
      alert("Copy failed.");
    }
  }

  function downloadImage(id) {
    const allImages = get(imagedata);
    const img = allImages.find(i => i.id === id);
    if (img) {
      const a = document.createElement("a");
      a.href = img.url;
      a.download = img.name || "image";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }

  function openImage(id) {
    const allImages = get(imagedata);
    const img = allImages.find(i => i.id === id);
    if (img) {
      window.open(img.url, "_blank");
    }
  }

  function downloadSelected() {
    const allImages = get(imagedata);
    for (const id of selectedImages) {
      const img = allImages.find(i => i.id === id);
      if (img) {
        const a = document.createElement("a");
        a.href = img.url;
        a.download = img.name || "image";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    }
  }

  function deleteSelected() {
    for (const id of selectedImages) {
      socket.emit("delete-image", id);
    }
    selectedImages.clear();
    selectedImages = new Set();
    showSidebar = false;
  }

  function deleteImage(id) {
    socket.emit("delete-image", id);
  }

  function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  function closeSidebar() {
    showSidebar = false;
    selectedImages.clear();
    selectedImages = new Set();
  }

  function handleOutsideClick(event) {
    if (
      !event.target.closest('.image-item') &&
      !event.target.closest('.sidebar') &&
      !event.target.closest('.controls') &&
      !event.target.closest('.drop-zone')
    ) {
      selectedImages.clear();
      selectedImages = new Set();
      showSidebar = false;
    }
  }

  let dims = {};
</script>

<div id="boardContainer" on:click={handleOutsideClick}>
  <div id="imageContainer">
    <div 
      class="drop-zone"
      class:active={dropZoneActive}
      on:dragover={handleDragOver}
      on:dragleave={handleDragLeave}
      on:drop={handleDrop}
    ><span class="material-symbols-outlined">
      pan_tool_alt
      </span>
      <input 
        id="income" 
        type="file" 
        multiple 
        accept="image/*" 
        on:change={(e) => onFilesSelected(e.target.files)} 
      />
    </div>

    <div class="controls">
      <button 
        on:click={toggleMultiSelect} 
        class:multi-select-active={multiSelectMode}
      >
        {multiSelectMode ? "Disable Multi-Select" : "Enable FER Multi-Select"}
      </button>
      <button on:click={downloadSelected} disabled={!selectedImages.size}>Download ({selectedImages.size})</button>
      <button on:click={deleteSelected} disabled={!selectedImages.size}>Delete ({selectedImages.size})</button>
    </div>

    <p>Total images: {$imagedata.length}</p>

    <div class="container">
      <div class="image-grid">
        {#each $imagedata as { id, url, name }}
          <div
            class="image-item" transition:scale = {{duration:500}}
            class:selected={selectedImages.has(id)} on:click|stopPropagation={(e) => selectImage(id, e)}
          >
            <img src={url} alt={name} />
            <div class="image-name">{name}</div>
            <button class="copy-btn" on:click|stopPropagation={() => copyImage(id)}>
              <span class="material-symbols-outlined">
                {copiedStates[id] ? 'check' : 'content_copy'}
              </span>
            </button>
            <button class="delete-btn" on:click|stopPropagation={() => deleteImage(id)}>
              <span class="material-symbols-outlined">
                delete
              </span>
            </button>
          </div>
        {/each}
      </div>
    </div>
  </div>

  {#if showSidebar}
    <div class="sidebar">
      <button class="close-btn" on:click={closeSidebar}>×</button>
      <h3>Selected Images ({selectedImages.size})</h3>
      
      <div class="sidebar-content"  transition:scale = {{duration:200}}>
        {#each Array.from(selectedImages) as id}
          {#each $imagedata.filter(img => img.id === id) as image}
            <div class="selected-image" >
              <div class = 'imgcontainer'>
              <img
                src={image.url}
                alt={image.name}
                on:load={(e) => {
                  dims[image.id] = {
                    w: e.target.naturalWidth,
                    h: e.target.naturalHeight
                  };
                }}
              />
            </div>
              <div class="image-actions">
              
                <button class="btnsidebar" on:click|stopPropagation={() => copyImage(image.id)}>
                  {copiedStates[image.id] ? 'Copied' : 'Copy'}
                </button>
                <button class="btnsidebar" on:click|stopPropagation={() => downloadImage(image.id)}>
                  Download
                </button>
                <button class="btnsidebar" on:click|stopPropagation={() => openImage(image.id)}>
                  Open
                </button>
             
              </div>
              <div class="image-info">
                <p><strong>Name:</strong> {image.name}</p>
                <p><strong>Type:</strong> {image.type}</p>
                <p><strong>Size:</strong> {formatBytes(image.size)}</p>
                <p><strong>Dimensions:</strong> 
                  {#if dims[image.id]}
                    {dims[image.id].w} × {dims[image.id].h} px
                  {:else}
                    Loading…
                  {/if}
                </p>
              </div>
            </div>
          {/each}
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  #boardContainer {
    display: flex
;
    position: fixed;
    inset: 0;
    background-color: #ffffff;
    overflow: hidden;
    flex-wrap: nowrap;
    justify-content: space-between;
    flex-direction: row;
  }

  #imageContainer {
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow-y: auto;
    padding: 20px;
    height: 94vh;
    width: 100%;
  }

  .container {
    background-color: #f5f5f5;
    width: fit-content;
    max-width: 95%;
    display: flex
;
    justify-content: center;
    padding: 1rem;
    border-radius: 2rem;
    height: fit-content;
  }

  .controls {
    margin-top: 2vh;
    display: flex;
    justify-content: center;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .controls button {
    border-radius: 0.5rem;
    border: 0;
    padding: 8px 16px;
  }

  .controls button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .controls button.multi-select-active {
    background-color: #007bff;
    color: white;
  }

  .image-grid {
    position: relative;
    display: flex
;
    gap: 10px;
    width: fit-content;
    height: fit-content;
    flex-wrap: wrap;
    justify-content: center;
  }

  .image-item {
    position: relative;
    padding: 5px;
    background: #3c3c3c54;
    cursor: pointer;
    width: 12rem;
    border-radius: .8rem;
    transition: .4s;
    height: fit-content;
  }

  .image-item:hover {
    box-shadow: rgba(0, 0, 0, 0.15) 1.95px 1.95px 2.6px;
    scale: 1.05;
  }

  .image-item.selected {
    background: #262626;
    box-shadow: #32325d40 0 50px 100px -20px, #0000004d 0 30px 60px -30px, #0a254059 0 -2px 6px inset;
    color: white;
    font-weight: bold;
    font-style: italic;
     }

  .image-item img {
    max-width: 100%;
    height: auto;
    display: block;
    border-radius: 0.5rem;
    box-shadow: rgba(67, 71, 85, 0.27) 0px 0px 0.25em, rgba(90, 125, 188, 0.05) 0px 0.25em 1em;
    transition: 0.2s ease;
    z-index: 0;
  }

  .image-item img:hover {
    scale: 0.95;
  }

  .image-name {
    font-size: 12px;
    text-align: left;
    word-break: break-word;
    padding: 6px 0 1px 3px;
    max-width: 75%;
  }

  .btnsidebar {
    border-radius: .3rem;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    background: #f0f0f0;
    color: #333;
    position: relative;
  }
  .delete-btn, .copy-btn {
    position: absolute;
    bottom: 3px;
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    border-radius: 0.3rem;
    color: #979797;
  }
  .delete-btn span, .copy-btn span {
    font-size: 15px;
  }

  .delete-btn span:hover, .copy-btn span:hover {
    color: #3c3c3c;
  }

  .delete-btn {
    right: 25px;
  }

  .copy-btn {
    right: 5px;
  }

  .sidebar {
    height: 97vh;
    background: transparent;
    padding: 12px;
    overflow-y: auto;
    z-index: 100;
    max-width: 25rem;
  }

  .close-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
  }

  .sidebar-content {

  }

  .selected-image {
    margin-bottom: 15px;
    position: relative;
    background-color: #262626;
    padding: .4rem;
    border-radius: 1rem;
    color: #c4c4c4;
  }
  .selected-image .imgcontainer{
    max-width: 100%;
    max-height: fit-content;
    display: flex;
    margin: 0 auto 10px;
    border-radius: .7rem;
    overflow: hidden;
  }

  .selected-image .imgcontainer img {
    width: 100%;
    transition: .3s;
  
  }
  .selected-image .imgcontainer img:hover{
    scale:1.5;
  }
  .image-actions {
    display: flex
;
    gap: 10px;
    justify-content: center;
    margin-bottom: 10px;
    flex-direction: row;
  }

  .image-actions button {
    border-radius: 0.3rem;
    border: none;
    padding: 6px 12px;
    cursor: pointer;
    background: #f0f0f0;
    color: #333;
  }

  .image-actions button:hover {
    background: #007bff;
    color: white;
  }

  .image-info {
    font-size: 14px;
  }

  .image-info p {
    margin: 5px 0;
  }

  .drop-zone {
    display: flex;
    position: relative;
    margin-top: 6vh;
    width: 75%;
    aspect-ratio: 6;
    border: 3px dashed #ccc;
    border-radius: 8px;
    text-align: center;
    transition: all .2s ease;
  }

  .drop-zone.active {
    border-color: #007bff;
    background-color: #e6f0ff;
  }
  .drop-zone span{
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: #c4c4c4;
    font-size: 3rem;
    animation: blink 4s infinite ease-in-out;
  }
  @keyframes blink{
    0%{
        color:#c4c4c4;
      color: #007bff;
    
    }
    50%{
      color:#c4c4c4;

    }
    100%{
     
      color: #007bff;
   
    }
  }

  #income {
    width: 100%;
    height: 100%;
    opacity: 0;
    position: absolute;
    top: 0;
    left: 0;
    cursor: pointer;
  }



  @media (max-width: 720px) {
    .sidebar{
      display: none !important;
    }
  }
</style>
