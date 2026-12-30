const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/vitaldrop');

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'connection error:'));
db.once('open', async () => {
  try {
    // List collections
    const collections = await db.db.listCollections().toArray();
    console.log('Collections:');
    collections.forEach(function(c) {
      console.log(' -', c.name);
    });
    
    // Try to find the user in "users" collection
    const usersCollection = db.db.collection('users');
    const user = await usersCollection.findOne({email: 'vitaldrop.admin@example.com'});
    
    if (user) {
      console.log('\nUSER FOUND in "users" collection:');
      console.log('  _id:', user._id);
      console.log('  Name:', user.name);
      console.log('  Email:', user.email);
      console.log('  Role:', user.role);
      console.log('  IsBlocked:', user.isBlocked);
      console.log('  Blood Group:', user.bloodGroup);
      console.log('  District:', user.district);
      console.log('  Upazila:', user.upazila);
      console.log('  Avatar:', user.avatar);
      console.log('  Created At:', user.createdAt);
      console.log('  Updated At:', user.updatedAt);
    } else {
      console.log('\nUSER NOT FOUND in "users" collection');
    }
    
    // Also check all users
    const allUsers = await usersCollection.find({}).toArray();
    console.log('\nTotal users in collection:', allUsers.length);
    allUsers.forEach(function(u, i) {
      console.log('  User', i+1, ':', u.email, 'role=', u.role);
    });
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
});