const CONFIG = {

    SUPABASE_URL: "https://rmsibxxrduywlaqoaunm.supabase.co",

    SUPABASE_KEY: "sb_publishable_eu_javbMP7p7GOrFaWRhVw_dwK30GgR"

};

window.addEventListener('load',()=>{

 const script=document.createElement('script');

 script.src='image-share.js?v=021';

 script.onerror=()=>{

  console.error('追加機能の読み込みに失敗しました');

 };

 document.body.append(script);

});

