<script>
  import { textSocket } from "../../lib/realtime";
  import { onMount } from "svelte";
  import { textdata } from "../../lib/store.js";
  import {slide,scale } from 'svelte/transition'
  let textDiv;

  onMount(() => {
    // Yêu cầu danh sách text ban đầu từ server
    textSocket.emit("request-initial-texts");

    // Lắng nghe sự kiện khi có text mới được thêm
    textSocket.on("text-added", ({ id, html }) => {
      textdata.update(arr => [...arr, { id, html }]);
    });

    // Lắng nghe sự kiện khi text bị xóa
    textSocket.on("text-deleted", id => {
      textdata.update(arr => arr.filter(t => t.id !== id));
    });

    // Dọn dẹp các sự kiện khi component bị hủy
    return () => {
      textSocket.off("text-added");
      textSocket.off("text-deleted");
    };
  });

  // Hàm gửi nội dung HTML qua WebSocket
  function sendText() {
    const html = textDiv.innerHTML.trim();
    if (html) {
      textSocket.emit("new-text", { html });
      textDiv.innerHTML = ""; // Xóa nội dung sau khi gửi
    }
  }

  // Hàm xóa text
  function deleteText(id) {
    textSocket.emit("delete-text", id);
  }

  // Hàm cập nhật nội dung khi chỉnh sửa
  function updateText(id, event) {
    const html = event.target.innerHTML.trim();
    if (html) {
      textSocket.emit("update-text", { id, html });
    }
  }
</script>

<div id="textContainer">
  <!-- Message list -->
  <div id="messageList">
    {#each $textdata as { id, html }}
      <div class="sendText" transition:slide={{duration:700}}>
        <div
          contenteditable="true"
          on:blur={(event) => updateText(id, event)}
        >
          {@html html}
        </div>
        <button on:click={() => deleteText(id)}>Xóa</button>
      </div>
    {/each}
  </div>

  <!-- Input section -->
  <div class="input-section">
    <div contenteditable="true" bind:this={textDiv} class="text-input" spellcheck="false"></div>
    <button on:click={sendText}>Gửi</button>
  </div>
</div>

<style>
  #textContainer {
    max-width: 70vw;
    min-width: 20vw;
    max-height: 70vh;
    background: #fff;
    border-radius: 1rem;
    box-shadow: rgba(0, 0, 0, 0.16) 0px 10px 36px 0px, rgba(0, 0, 0, 0.06) 0px 0px 0px 1px;
    display: flex;
    flex-direction: column;
    margin: auto;
    position: relative;
    overflow: hidden;
    transition: 0.3s;
  }
  #textContainer:hover{
    scale:1.2;
  }
  #messageList {
    flex: 1;
    overflow-y: auto;
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .sendText {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    background: transparent;
    border-radius: 6px;
    height: max-content;
    flex-direction: column;

  }

  .sendText div[contenteditable] {
    flex: 1;
    padding: 8px;
    border: 1px solid #ccc;
    border-radius: 4px;
    min-height: 30px;
    background: #fff;
    outline: none;
    max-height: 45vh;
    overflow: auto;
  }

  .sendText div[contenteditable]:focus {
    border-color: #007bff;
    box-shadow: 0 0 5px rgba(0, 123, 255, 0.3);
  }

  .sendText button {
    padding: 6px 12px;
    border-radius: 0.3rem;
    border: none;
    background-color: #dc3545;
    color: white;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .sendText button:hover {
    background-color: #b02a37;
  }

  .input-section {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 1.5vh;
    border-top: 1px solid #ddd;
    background: #f8f8f8;
  }

  .text-input {
    flex: 1;
    padding: 8px;
    border: 1px solid #ccc;
    border-radius: 4px;

    background: #fff;
    outline: none;
    max-height: 22vh;
    overflow: auto;
  }

  .text-input:focus {
    border-color: #007bff;
    box-shadow: 0 0 5px rgba(0, 123, 255, 0.3);
  }

  .input-section button {
  
    font-size: 1.5vh;
    padding: 6px 12px;
    border-radius: .3rem;
    border: none;
    background-color: #007bff;
    color: #fff;
    cursor: pointer;
    transition: background-color .2s;
  }

  .input-section button:hover {
    background-color: #0056b3;
  }

</style>