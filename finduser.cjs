const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/vitaldrop');
const User = mongoose.model('User', new mongoose.Schema({name: String, email: String, role: String, isBlocked: Boolean}));
User.findOne({email: 'vitaldrop.admin@example.com'}).then(u => { 
  console.log('Found:', u ? u.name + ' role=' + u.role + ' isBlocked=' + u.isBlocked : 'not found'); 
  mongoose.disconnect(); 
}).catch(err => { 
  console.error('Error:', err.message); 
  mongoose.disconnect(); 
});