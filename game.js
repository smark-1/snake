function storage_get(key){
    try { return localStorage.getItem(key); }catch (e){ return null; }
}
function storage_set(key, value){
    try { localStorage.setItem(key, value); }catch (e){}
}

let snake = [];
const game_rows = 30;
const game_columns = 30;
let snake_direction = "up";
let snake_skin = storage_get("snake_skin") || "skin6";
const board_boxes = [];

let food = [];
const start_speed = 100;
let speed = start_speed;
let paused = false;
let game_over = false;
let loop_timer = null;
const desktop_media = window.matchMedia("(min-width: 960px)");
function is_desktop(){
    return desktop_media.matches;
}
const skins = ["", "skin8", "skin9", "skin10", "skin1", "skin2", "skin3", "skin4", "skin5", "skin6"];
const opposite_direction = { up: "down", down: "up", left: "right", right: "left" };

function schedule_loop(){
    clearTimeout(loop_timer);
    loop_timer = setTimeout(loop, speed);
}

function change_skin(skin){
    snake_skin=skin;
    storage_set("snake_skin",skin);
    render_skins();
    close_snake_skins();
}

function render_skins(){
    const grid = document.getElementById("skins_grid");
    grid.innerHTML = "";
    skins.forEach((skin, index) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "skin-option" + (skin === snake_skin ? " selected" : "");
        option.setAttribute("aria-label", "Snake skin " + (index + 1));
        for (let i = 0; i < 9; i++){
            const box = document.createElement("span");
            box.className = "box snake " + skin;
            box.style.animationDelay = (150 + i * 150) + "ms";
            option.appendChild(box);
        }
        option.addEventListener("click", () => change_skin(skin));
        grid.appendChild(option);
    });
}

function getLeaderBoardScoresFromDB(){
    if (!SHEETDB_API_KEY){ return; }
    const xhttp = new XMLHttpRequest();
    xhttp.timeout = 8000;
    xhttp.onreadystatechange = function() {
        if (this.readyState === 4 && this.status === 200) {
            storage_set("leader_board_time",String(Date.now()));
            storage_set("leaderboard_scores",this.responseText.toString());
            displayLeaderBoard();
        }
    };
    try{
        xhttp.open("GET", `https://sheetdb.io/api/v1/${SHEETDB_API_KEY}?sheet=${SHEETDB_LEADERBOARD_SHEET}&sort_by=high&sort_order=desc`, true);
        xhttp.send();
    }catch(e){}
}

function displayLeaderBoard(){
    if(storage_get("leader_board_time")){

        const current_leader_board_time = parseInt(storage_get("leader_board_time"));
        const current_time = Date.now();

        const next_refresh_time = current_leader_board_time + SECONDS_TILL_NEXT_REFRESH_SCORE;

        if(next_refresh_time<current_time){
            //time to refresh
            getLeaderBoardScoresFromDB();
        }
        else{
            const d = new Date(next_refresh_time);
            document.getElementById('refresh_time').innerHTML=d.toTimeString();
        }
        
    }else{
        getLeaderBoardScoresFromDB();
    }

    const leader_board = document.getElementById("leader_board_text");

    let scores = [];
    try { scores = JSON.parse(storage_get("leaderboard_scores") || "[]"); } catch (e) { scores = []; }
    if (!Array.isArray(scores)){ scores = []; }
    leader_board.innerHTML="";
    if (!scores.length){
        leader_board.innerHTML = '<li>no scores yet</li>';
        return;
    }
    for (let i in scores){
        const item = document.createElement("li");
        item.textContent = scores[i].name + " - " + scores[i].high;
        leader_board.appendChild(item);
    }
}

function update_viewport_height(){
    document.documentElement.style.setProperty("--app-height", Math.round(window.innerHeight) + "px");
}

function loadGame(){
    update_viewport_height();
    if (is_desktop()){
        displayLeaderBoard();
    }
    const game_board = document.getElementById("game-board");

    for (let i = 0; i < game_rows; i++){
        const row = document.createElement("div");
        const row_boxes = [];
        game_board.appendChild(row);
        row.classList.add("game-row");
        if (i===0 || i===game_rows-1){
            row.classList.add("border");
        }
        for(let j=0; j < game_columns; j++){
            const box = document.createElement("div");
            box.classList.add("box");
            row.appendChild(box);
            row_boxes.push(box);
        }
        board_boxes.push(row_boxes);
    }
    if (is_desktop()) {
        if (storage_get("user_name") == null) {
            const name = prompt("Leaderboard name? (cancel to skip)");
            if (name != null) {
                storage_set("user_name", name);
            } else {
                storage_set("user_name", "");
            }
        }
    }

    render_skins();
    setup_touch_controls();
    update_overlay();
    document.getElementById("highscore").innerHTML=storage_get("snake_game_high_score") || "0";
    document.getElementById("score").innerHTML="0";
    add_start_snake();
    add_food();
    load_messages();
    schedule_loop();
}

function set_direction(dir){
    if (game_over){
        restart();
    }
    if (snake_direction !== opposite_direction[dir]){
        snake_direction = dir;
    }
}

function keypress(e){
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable)){
        if (e.key === "Escape"){
            e.target.blur();
        }
        return;
    }
    const key = e.key;
    if (e.target && e.target.tagName === "BUTTON" && (key === "Enter" || key === " ")){
        return;
    }
    if (key === "Escape"){
        if (document.getElementById("leaderboard").classList.contains("active")){
            close_leaderboard();
        }else if (document.getElementById("skins").classList.contains("active")){
            close_snake_skins();
        }else if (game_over){
            restart();
        }
        return;
    }
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)){
        e.preventDefault();
    }

    // arrow keys / WASD
    const lower = key.toLowerCase();
    if (key === "ArrowUp" || lower === "w"){ set_direction("up"); }
    if (key === "ArrowRight" || lower === "d"){ set_direction("right"); }
    if (key === "ArrowLeft" || lower === "a"){ set_direction("left"); }
    if (key === "ArrowDown" || lower === "s"){ set_direction("down"); }

    // pause: p
    if (lower === "p"){
        toggle_pause();
    }

    // enter: restart
    if (key === "Enter"){
        if (game_over){
            restart();
        }
    }

    // space: restart or pause
    if (key === " "){
        if (game_over){
            restart();
        }else if (is_popup_open()){
            if (document.getElementById("leaderboard").classList.contains("active")){
                close_leaderboard();
            }else if (document.getElementById("skins").classList.contains("active")){
                close_snake_skins();
            }
        }else{
            toggle_pause();
        }
    }
}

function add_start_snake(){
    add_snake_piece(Math.floor(game_rows/2),Math.floor(game_columns/2));
    add_snake_piece(Math.floor(game_rows/2),Math.floor(game_columns/2+1));
}

function add_snake_piece(row,col,end=false){
    if (end===true){
        snake.push([row,col]);
    }else{
        snake.unshift([row,col]);
    }
    const box = getbox(row,col);
    if (box){ box.className ="box snake "+snake_skin; }
}

function getbox(row,col){
    return (board_boxes[row] && board_boxes[row][col]) ? board_boxes[row][col] : null;
}

function add_food(){
    let row = Math.floor(Math.random() * game_rows - 4);
    let column = Math.floor(Math.random() * game_columns - 4);

    row=Math.max(row, 2);
    column=Math.max(column, 2);
    let snake_col = column + 2;
    let snake_row = row + 2;
    const food_box = getbox(snake_row,snake_col);
    if (food_box){ food_box.classList.add("food"); }
    food=[snake_row,snake_col];
    
    while(snake_is_at(food[0],food[1])){
        const old = getbox(food[0],food[1]);
        if (old){ old.classList.remove("food"); }
        row = Math.floor(Math.random() * game_rows - 4);
        column = Math.floor(Math.random() * game_columns - 4);

        row=Math.max(row, 2);
        column=Math.max(column, 2);
        snake_col = column + 2;
        snake_row = row + 2;
        const next = getbox(snake_row,snake_col);
        if (next){ next.classList.add("food"); }
        food=[snake_row,snake_col];
    }
    
}

function clear_board(){
    for (let i = 0; i < game_rows; i++){
        const row = board_boxes[i];
        for(let j=0; j < row.length; j++){
            row[j].classList.remove("snake");
        }
    }
}

let last_focused = null;

function is_popup_open(){
    return document.querySelector(".popup.active, #leaderboard.active") !== null;
}

function update_overlay(){
    document.getElementById("scrim").classList.toggle("visible", is_popup_open());
}

function focus_modal(modal){
    if (!is_popup_open()){
        last_focused = document.activeElement;
    }
    const target = modal.querySelector("input, button") || modal;
    target.focus();
}

function restore_focus(){
    if (!is_popup_open()){
        if (last_focused && typeof last_focused.focus === "function"){
            last_focused.focus();
        }
        last_focused = null;
    }
}

function toggle_pause(){
    if (document.getElementById("leaderboard").classList.contains("active")){
        close_leaderboard();
        return;
    }
    const paused_div=document.getElementById("skins");
    if(paused===true){
        close_snake_skins();
    }else{
        paused_div.classList.add("active");
        paused=true;
        clearTimeout(loop_timer);
        update_overlay();
    }
}

function lose(){
    // update high score
    if(snake.length>document.getElementById("highscore").innerHTML){
        storage_set("snake_game_high_score", String(snake.length));
        document.getElementById("highscore").innerHTML=snake.length;
        
        //save to spreadsheet and add to local leaderboard if the user has a username
        if(storage_get("user_name")!=null && storage_get("user_name")!==""){
            if (typeof axios !== "undefined" && SHEETDB_API_KEY){
                axios.post(`https://sheetdb.io/api/v1/${SHEETDB_API_KEY}`,{
                    "data": {
                        "name": storage_get("user_name"),
                        "score": snake.length
                        }
                }).catch(() => {});
            }

            let scores = [];
            try { scores = JSON.parse(storage_get("leaderboard_scores") || "[]"); } catch (e) { scores = []; }
            if (!Array.isArray(scores)){ scores = []; }
            const player_name = storage_get("user_name");
            const existing = scores.find((score) => score.name === player_name);
            if (existing){
                existing.high = Math.max(parseInt(existing.high) || 0, snake.length);
            }else{
                scores.push({ name: player_name, high: "" + snake.length });
            }
            scores.sort((score1,score2) => parseInt(score2.high) - parseInt(score1.high));
            storage_set("leaderboard_scores",JSON.stringify(scores));
            displayLeaderBoard();
        }
    }
    document.getElementById("lastscore").innerHTML=snake.length;
    clear_board();
    const food_box = getbox(food[0],food[1]);
    if (food_box){ food_box.classList.remove("food"); }

    document.getElementById("lost_score").innerHTML=snake.length;
    snake=[];
    game_over=true;
    clearTimeout(loop_timer);
    document.getElementById("lost").classList.add("active");
    update_overlay();
    focus_modal(document.getElementById("lost"));
}

function restart(){
    game_over=false;
    snake=[];
    snake_direction="up";
    speed=start_speed;
    clearTimeout(loop_timer);
    document.getElementById("lost").classList.remove("active");
    document.getElementById("skins").classList.remove("active");
    document.getElementById("leaderboard").classList.remove("active");
    paused=false;
    update_overlay();
    restore_focus();
    add_start_snake();
    add_food();
    document.getElementById("score").innerHTML=snake.length;
    schedule_loop();
}

function snake_is_at(row,col){
    for (let i = 0; i < snake.length; i++){
        if (snake[i][1]===col&&snake[i][0]===row){
            return true;
        }
    }
    return false;    
}

function loop(){
    if (paused){
        return 0;
    }
    let snake_head = snake[0];
    if(snake_head[0]<=0){
        lose();
        return 0;
    }else if(snake_head[1]<=0){
        lose();
        return 0;
    }else if(snake_head[0]>=game_rows-1){
        lose();
        return 0;
    }else if(snake_head[1]>=game_columns-1){
        lose();
        return 0;
    }
    
    for (let i = 1; i < snake.length; i++){
        if (snake[i][1]===snake_head[1]&&snake[i][0]===snake_head[0]){
            lose();
            return 0;
        }
    }
    
    
    
    
    const tail_box = getbox(snake[snake.length-1][0],snake[snake.length-1][1]);
    if (tail_box){ tail_box.classList.remove("snake"); }
    snake.pop();
    if (snake_direction==="up"){
        add_snake_piece(snake[0][0]-1,snake[0][1]);
    }
    if (snake_direction==="down"){
        add_snake_piece(snake[0][0]+1,snake[0][1]);
    }
    if (snake_direction==="left"){
        add_snake_piece(snake[0][0],snake[0][1]-1);
    }
    
    if (snake_direction==="right"){
        add_snake_piece(snake[0][0],snake[0][1]+1);
    }
    
    

    
    if (food[1]===snake[0][1] && food[0]===snake[0][0]){
        const food_box = getbox(food[0],food[1]);
    if (food_box){ food_box.classList.remove("food"); }
        add_food();
        speed-=1;
        speed=Math.max(50,speed);
        add_snake_piece(snake[snake.length-1][0],snake[snake.length-1][1],end=true);
        
    }

    document.getElementById("score").innerHTML=snake.length;
    schedule_loop();
}

function load_messages(){
    if (!is_desktop()){ return; }

    const xhttp2 = new XMLHttpRequest();
    xhttp2.timeout = 5000;
    xhttp2.onreadystatechange = function() {
        if (this.readyState === 4 && this.status === 200) {
            document.getElementById("messages").innerHTML=this.responseText;
        }else if (this.readyState === 4){
            document.getElementById("messages").textContent="Could not load messages.";
        }
    };
    xhttp2.onerror = function(){
        document.getElementById("messages").textContent="Could not load messages.";
    };
    try {
        xhttp2.open("GET", "./messages.html", true);
        xhttp2.send();
    }catch (e){
        document.getElementById("messages").textContent="Could not load messages.";
    }
}

function save_player_name(){
    const input = document.getElementById("player_name");
    const btn = document.getElementById("save_name_btn");
    storage_set("user_name", input.value.trim());
    btn.textContent = "saved";
    input.blur();
    setTimeout(() => { btn.textContent = "save"; }, 1200);
}

function open_snake_skins(){
    document.getElementById("player_name").value = storage_get("user_name") || "";
    document.getElementById("skins").classList.add("active");
    document.getElementById("lost").classList.remove("active");
    document.getElementById("leaderboard").classList.remove("active");
    paused = true;
    clearTimeout(loop_timer);
    update_overlay();
    focus_modal(document.getElementById("skins"));
}

function close_snake_skins(){
    document.getElementById("skins").classList.remove("active");
    paused=false;
    update_overlay();
    restore_focus();
    if (game_over) {
        restart();
    } else {
        schedule_loop();
    }
}

function open_leaderboard(){
    if (game_over){ return; }
    displayLeaderBoard();
    const lb = document.getElementById("leaderboard");
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.classList.add("active");
    document.getElementById("skins").classList.remove("active");
    paused = true;
    clearTimeout(loop_timer);
    update_overlay();
    focus_modal(lb);
}

function close_leaderboard(){
    const lb = document.getElementById("leaderboard");
    lb.removeAttribute("role");
    lb.removeAttribute("aria-modal");
    lb.classList.remove("active");
    paused = false;
    update_overlay();
    restore_focus();
    if (game_over) {
        restart();
    } else {
        schedule_loop();
    }
}

// Touch controls: responsive swipes + on-screen D-pad
function setup_touch_controls(){
    const swipe_min_distance = 24;
    const swipe_max_time = 800;
    let swipe_start = null;

    document.querySelectorAll(".dpad-btn[data-direction]").forEach((btn) => {
        btn.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            btn.classList.add("pressed");
            set_direction(btn.dataset.direction);
        });
        const release = () => btn.classList.remove("pressed");
        btn.addEventListener("pointerup", release);
        btn.addEventListener("pointerleave", release);
        btn.addEventListener("pointercancel", release);
    });

    document.getElementById("game_area").addEventListener("touchmove", (e) => {
        if (e.touches.length === 1){
            e.preventDefault();
        }
    }, { passive: false });

    document.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1 || is_popup_open() || e.target.closest("button, .popup, #leaderboard")){
            swipe_start = null;
            return;
        }
        swipe_start = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            time: Date.now()
        };
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
        if (!swipe_start || e.touches.length > 0 || e.changedTouches.length !== 1){
            swipe_start = null;
            return;
        }
        const dx = e.changedTouches[0].clientX - swipe_start.x;
        const dy = e.changedTouches[0].clientY - swipe_start.y;
        const elapsed = Date.now() - swipe_start.time;
        swipe_start = null;

        if (is_popup_open() || elapsed > swipe_max_time){ return; }
        if (Math.max(Math.abs(dx), Math.abs(dy)) < swipe_min_distance){ return; }
        if (Math.abs(dx) > Math.abs(dy)){
            set_direction(dx > 0 ? "right" : "left");
        }else{
            set_direction(dy > 0 ? "down" : "up");
        }
    }, { passive: true });

    document.addEventListener("touchcancel", () => { swipe_start = null; });
}

setInterval(function(){ load_messages();  }, 5000);
document.addEventListener("keydown", keypress);
window.addEventListener("resize", () => {
    update_viewport_height();
    if (!is_desktop() && document.getElementById("leaderboard").classList.contains("active")){
        close_leaderboard();
    }
});
window.addEventListener("orientationchange", update_viewport_height);
window.addEventListener("load", () => loadGame());

