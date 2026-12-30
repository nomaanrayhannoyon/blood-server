const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/vitaldrop');
const User = mongoose.model('User', new mongoose.Schema({name: String, email: String, role: String, isBlocked: Boolean}));
User.updateOne({email: 'vitaldrop.admin@example.com'}, {$set: {role: 'admin', isBlocked: false}}).then(result => { console.log('Matched:', result.matchedCount, 'Modified:', result.modifiedCount); process.exit(0); }).catch(err => { console.error('Error:', err.message); process.exit(1); });