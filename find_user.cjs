const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/vitaldrop');

// Use the User model from the server
const UserModel = mongoose.model('User', new mongoose.Schema({
  name: String, email: String, password: String, bloodGroup: String,
  district: String, upazila: String, avatar: String,
  role: String, isBlocked: Boolean, createdAt: Date, updatedAt: Date
}));

UserModel.findOne({ email: 'vitaldrop.admin@example.com' })
  .then(user => {
    if (user) {
      console.log('USER FOUND:');
      console.log('  Name:', user.name);
      console.log('  Email:', user.email);
      console.log('  Role:', user.role);
      console.log('  IsBlocked:', user.isBlocked);
      console.log('  Blood Group:', user.bloodGroup);
      console.log('  District:', user.district);
      console.log('  Upazila:', user.upazila);
      console.log('  Avatar:', user.avatar);
      console.log('  Created At:', user.createdAt);
    } else {
      console.log('USER NOT FOUND with UserModel');
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Error finding user:', err.message);
    process.exit(1);
  });