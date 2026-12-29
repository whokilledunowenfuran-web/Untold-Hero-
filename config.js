const CONFIG = {

    SUPABASE_URL: "現在のURL",

    SUPABASE_KEY: "現在のキー"

};

window.addEventListener('load',()=>{

 const script=document.createElement('script');

 script.src='image-share.js?v=021';

 script.onerror=()=>{

  console.error('追加機能の読み込みに失敗しました');

 };

 document.body.append(script);

});

