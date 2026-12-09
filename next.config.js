module.exports={
 async rewrites(){return[{source:'/',destination:'/index.html'},{source:'/admin',destination:'/admin.html'}]},
 async headers(){return[{source:'/(.*)',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'}]}]}
};
