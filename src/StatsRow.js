import './StatsRow.css'
import Swal from 'sweetalert2';
import StockSVG from './stock.svg'
import { db } from './firebase_db';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

const options = {
  weekday: 'short',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hour12: true
};

function StatsRow(props) {

  const { onBuyGetMyStock } = props;
  const { OnSetOnStockRowClick } = props;
  
  let userId;

  const percentage = ((props.price - props.openPrice)/props.openPrice) * 100;
  const isPositive = percentage >= 0;
  let new_shares = 0;   // Initialize new_shares with 0
  let shares_to_sell = 0;

  /** Function return meanings: 
   * True = user logged in ------ False = user not logged in */
  const checkUserLogInStatus = () => {
    if(!props.isLoggedIn){
      // sweetalert error pop up
      Swal.fire({
        title: 'Must Log In!',
        icon: 'error',
        text: 'You must login inorder to purchase your desired stock',
      });
      return false;
    }
    return true;
  };

  // buy stock share function. /** This function is triggered when buy button is clicked */
  async function buyStock () {

    let num_shares = 0;

    // First check if the user is logged in
    if(!checkUserLogInStatus()){
      return;
    }

    // Input how many shares user wants to buy
    Swal.fire({
      title: `Purchase ${props.name} Stock`,
      input: 'number',
      inputLabel: 'Number of Shares',
      inputPlaceholder: 'Enter number of shares you want to purchase',
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) {
          return 'You need to write something!';
        }
        if (value === '0') {
          return 'Invalid input: Number of shares cannot be zero';
        }
      }
    }).then((result) => {           /** Number of shares bought must be greater than 0 */
      if (result.isConfirmed) {

        const inputValue = result.value;
        num_shares = inputValue;
        // Handle the input value when the user clicks the submit button
        console.log('Input value:', inputValue);

        new_shares = num_shares;
        const num_shares_tmp = new_shares;
        console.log(`Number of shares purchased ${new_shares}`);

        let totalPurchasePriceOfNewShares = Number(props.price*new_shares).toFixed(2);
        console.log(`Total Purchase Price of New Shares of ${props.name} stock: ${totalPurchasePriceOfNewShares}`);
        
        // Authenticate with firebase
        const uid = firebase.auth().currentUser.uid;
        userId = uid;
    
        let old_shares = 0;
        let myArray = [props.name, new_shares];     // an array composed of company name and new_shares count
        const companyName = props.name;             // Variable for firestore label name ***uses computed property names syntax***
    
        /** Must Check if user has purchased stocks of this company before */
        console.log(userId);
        const userDocRef = db.collection("users").doc(userId);
        userDocRef
        .get()
        .then((doc) => {      /* Everything has to be done inside the then block */
          if (doc.exists) {
            const userData = doc.data(); // get the user data
            // console.log(userData);
            // Traverse userData list
            const userDataList = Object.keys(userData).map((key) => ({
              key,
              value: userData[key],
            }));
            userDataList.forEach((item) => {
              if(item.key == props.name){
                // console.log(item.key, item.value);
                // console.log(item.value[1]);
                old_shares = parseInt(item.value[1]);
                new_shares = parseInt(new_shares);
                new_shares = new_shares + old_shares;
              }
            });
          } 
          else {
            console.log("No such user document");
          }
    
          // Update database accordingly
          myArray = [props.name, new_shares];
          // Save to database with company as the label thus making it easier to query
          db.collection('users').doc(uid).update({
              [companyName]: myArray                    /** array to push into firestore will have the items as such: item[0]=companyName, item[1]=shareCount */
            })
            .then(() => {
              console.log('User data updated successfully.');
            })
            .catch((error) => {
              console.error('Error updating user data:', error);
            });

          if (num_shares_tmp) {
            
            onBuyGetMyStock();    // used it as well just to see if it works or not !! Surprise Surprise It works !!
            
            // sweetalert success pop up
            Swal.fire({
              title: `${num_shares_tmp} Shares of ${props.name} Stock has been Purchased`,
              icon: 'success',
              text: props.name,
            });
          }
          console.log(`${new_shares} shares owned by Client`);

          /** 
           * Record total purchase price of the new shares
           * Check if total purchase price exists or not
           * if it exists then add to the previous value else create it
          **/ 
          userDocRef
          .get()
          .then((doc) => {      /* Everything has to be done inside the then block */
            if (doc.exists) {
              const userData = doc.data(); // get the user data
              // console.log(userData);
              if (userData.hasOwnProperty('Total Purchase Price')) {
                console.log("StatsRow.js: Total Purchase Price Field exists");
                const oldTotalPurchasePrice = userData['Total Purchase Price'];
                console.log(`oldTotalPurchasePrice: ${oldTotalPurchasePrice}`);
                totalPurchasePriceOfNewShares = parseInt(totalPurchasePriceOfNewShares) + parseInt(oldTotalPurchasePrice);
              }
            } 
            else {
              console.log("No such user document");
            }

            // Update database accordingly
            // Save to database
            db.collection('users').doc(uid).update({
              'Total Purchase Price': totalPurchasePriceOfNewShares
              })
              .then(() => {
                console.log('User data updated successfully.');
              })
              .catch((error) => {
                console.error('Error updating user data:', error);
              });
          })
          .catch((error) => {
            console.log("Error getting user document:", error);
          });

          
          /** 
           * Record the buy transaction in firebase 
           * Store share count,stock name, stock price, date and time, buy flag
          **/ 
          userDocRef
          .get()
          .then((doc) => {      /* Everything has to be done inside the then block */
            if (doc.exists) {
              const userData = doc.data(); // get the user data
              // console.log(userData);

              // Array to store [share_count, stock_name, stock_price, date_and_time, buy_flag]
              const currentDateAndTime = new Date();
              const formattedDateTime = currentDateAndTime.toLocaleString('en-US', options).replace('GMT', '');
              console.log(`Buy Transaction at ${formattedDateTime}`);
              let transactionArray = [parseInt(num_shares_tmp), props.name, props.price, formattedDateTime, 'BUY'];

              // if previous transactions happened
              if (userData.hasOwnProperty('Transactions')) {

                console.log("StatsRow.js: Transactions exists");
                console.log(userData['Transactions']);
                let tempTransactionArray = userData['Transactions'];
                // Add the items of transactionArray at the back of tempTransactionArray
                tempTransactionArray.push(...transactionArray);

                console.log(tempTransactionArray);

                // Save to database
                db.collection('users').doc(uid).update({
                  'Transactions': tempTransactionArray
                  })
                  .then(() => {
                    console.log('User data updated successfully.');
                  })
                  .catch((error) => {
                    console.error('Error updating user data:', error);
                  });
              }
              else{

                console.log("StatsRow.js: Transactions doesn't exist");

                // Save to database
                db.collection('users').doc(uid).update({
                  'Transactions': transactionArray
                  })
                  .then(() => {
                    console.log('User data updated successfully.');
                  })
                  .catch((error) => {
                    console.error('Error updating user data:', error);
                  });
              }
            } 
            else {
              console.log("No such user document");
            }

          })
          .catch((error) => {
            console.log("Error getting user document:", error);
          });


        })
        .catch((error) => {
          console.log("Error getting user document:", error);
        });
    
        // trigger fetch from firebase to get recently modified data
        onBuyGetMyStock();

      } else {
        // Handle the case when the user clicks the cancel button
        console.log('User cancelled the input');
      }
    });

  };

  async function sellStock () {
    
    let num_shares = 0;
    let user_trying_to_overSell_flag = false;

    // Input how many shares user wants to sell
    Swal.fire({
      title: `Sell ${props.name} Stock`,
      input: 'number',
      inputLabel: 'Number of Shares',
      inputPlaceholder: 'Enter number of shares you want to sell',
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) {
          return 'You need to write something!';
        }
        if (value === '0') {
          return 'Invalid input: Number of shares cannot be zero';
        }
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const inputValue = result.value;
        num_shares = inputValue;
        // Handle the input value when the user clicks the submit button
        console.log('Input value:', inputValue);

        shares_to_sell = num_shares;
        const num_shares_tmp = shares_to_sell;
        console.log(`Number of shares to sell ${shares_to_sell}`);

        let totalSellingPrice = Number(props.price*shares_to_sell).toFixed(2);
        let totalPurchasePrice = 0;
        console.log(`Total Selling Price of Shares of ${props.name} stock: ${totalSellingPrice}`);
    
        // Authenticate with firebase
        const uid = firebase.auth().currentUser.uid;
        userId = uid;
    
        let old_shares = 0;
        let myArray = [props.name, shares_to_sell];     // an array composed of company name and new_shares count
        const companyName = props.name;                 // Variable for firestore label name ***uses computed property names syntax***
    
        /* Must check that user isn't trying to sell more shares then he already has */
        console.log(userId);
        const userDocRef = db.collection("users").doc(userId);
        userDocRef
        .get()
        .then((doc) => {      /* Everything has to be done inside the then block */
          if (doc.exists) {
            const userData = doc.data(); // get the user data
            // Traverse userData list
            const userDataList = Object.keys(userData).map((key) => ({
              key,
              value: userData[key],
            }));
            userDataList.forEach((item) => {
              if(item.key == props.name){
                // console.log(item.key, item.value); // console.log(item.value[1]);
                
                old_shares = parseInt(item.value[1]);
                shares_to_sell = parseInt(shares_to_sell);

                if(shares_to_sell > old_shares){
                  console.log('user is trying to request to sell more shares than he already own');
                  // set shares to sell to 0 and set flag
                  shares_to_sell = 0;
                  user_trying_to_overSell_flag = true;                                 
                }

                shares_to_sell = old_shares - shares_to_sell;
              }
            });
          } 
          else {
            console.log("No such user document");
          }
    
          // Update database accordingly
          if(shares_to_sell > 0){
            myArray = [props.name, shares_to_sell];
            db.collection('users').doc(uid).update({
                [companyName]: myArray
              })
              .then(() => {
                console.log('User data updated successfully.');
              })
              .catch((error) => {
                console.error('Error updating user data:', error);
              });
          }
          else{     //  delete a specific field [companyName] from a document, we need to use the FieldPath and FieldValue classes provided by Firebase Firestore.
            db.collection('users').doc(uid).update({
              [companyName]: firebase.firestore.FieldValue.delete()
            })
            .then(() => {
              console.log('Field deleted successfully.');
            })
            .catch((error) => {
              console.error('Error deleting field:', error);
            });
          }
    
          if (num_shares_tmp && !user_trying_to_overSell_flag) {

            onSellGetMyStock();    // used it as well just to see if it works or not !! Surprise Surprise It works !!

            // sweetalert success pop up
            Swal.fire({
              title: `${num_shares_tmp} Shares of ${props.name} Stock has been Sold`,
              icon: 'success',
              text: props.name,
            });
          }
          else {
            Swal.fire({
              title: 'Invalid Transaction',
              text: 'You are trying to sell more shares than you own.',
              icon: 'warning',
              confirmButtonText: 'OK'
            }); 
          }

          console.log(`${shares_to_sell} shares owned by Client`);

          /** 
           * Record total selling price of the shares to sell
           * Check if total purchase price exists or not
           * if it exists then subtract to the previous value else do nothing don't update database
          **/ 
          if(!user_trying_to_overSell_flag){

            userDocRef
            .get()
            .then((doc) => {      /* Everything has to be done inside the then block */
              if (doc.exists) {
                const userData = doc.data(); // get the user data
                // console.log(userData);
                if (userData.hasOwnProperty('Total Purchase Price')) {
                  console.log("sellStock: Total Purchase Price Field exists");
                  const oldTotalPurchasePrice = userData['Total Purchase Price'];
                  console.log(`sellStock: oldTotalPurchasePrice: ${oldTotalPurchasePrice}`);
                  totalPurchasePrice = parseInt(oldTotalPurchasePrice) - parseInt(totalSellingPrice);
                }
              } 
              else {
                console.log("No such user document");
              }

              // Update database accordingly
              // Save to database
              if(totalPurchasePrice){       // if purchase price is not zero
                db.collection('users').doc(uid).update({
                  'Total Purchase Price': totalPurchasePrice
                  })
                  .then(() => {
                    console.log('User data updated successfully.');
                  })
                  .catch((error) => {
                    console.error('Error updating user data:', error);
                  });  
              }
            })
            .catch((error) => {
              console.log("Error getting user document:", error);
            });

            /** 
             * Record the sell transaction in firebase 
             * Store share count,stock name, stock price, date and time, sell_flag
            **/ 
            userDocRef
            .get()
            .then((doc) => {      /* Everything has to be done inside the then block */
              if (doc.exists) {
                const userData = doc.data(); // get the user data
                // console.log(userData);

                // Array to store [share_count, stock_name, stock_price, date_and_time, sell_flag]
                const currentDateAndTime = new Date();
                const formattedDateTime = currentDateAndTime.toLocaleString('en-US', options).replace('GMT', '');
                console.log(`Sell Transaction at ${formattedDateTime}`);
                let transactionArray = [parseInt(num_shares_tmp), props.name, props.price, formattedDateTime, 'SELL'];

                // if previous transactions happened
                if (userData.hasOwnProperty('Transactions')) {

                  console.log("StatsRow.js: Transactions exists");
                  console.log(userData['Transactions']);
                  let tempTransactionArray = userData['Transactions'];
                  // Add the items of transactionArray at the back of tempTransactionArray
                  tempTransactionArray.push(...transactionArray);

                  // Save to database
                  db.collection('users').doc(uid).update({
                    'Transactions': tempTransactionArray
                    })
                    .then(() => {
                      console.log('User data updated successfully.');
                    })
                    .catch((error) => {
                      console.error('Error updating user data:', error);
                    });
                }
                else{

                  console.log("StatsRow.js: Transactions doesn't exist");

                  // Save to database
                  db.collection('users').doc(uid).update({
                    'Transactions': transactionArray
                    })
                    .then(() => {
                      console.log('User data updated successfully.');
                    })
                    .catch((error) => {
                      console.error('Error updating user data:', error);
                    });
                }
              } 
              else {
                console.log("No such user document");
                

              }

            })
            .catch((error) => {
              console.log("Error getting user document:", error);
            });

          }

      


        })
        .catch((error) => {
          console.log("Error getting user document:", error);
        });
    
        // trigger fetch from firebase to get recently modified data
        onSellGetMyStock();

      } else {
        // Handle the case when the user clicks the cancel button
        console.log('User cancelled the input');
      }
    });

  };

  function onSellGetMyStock() {
    onBuyGetMyStock();
  }

  return (
    <div className="row">
        <div className='buy_button_container'>
          {!props.shares &&
            <button id='buy_button' className='button-37' disabled={!Number.isFinite(props.price)} onClick={buyStock}>Buy</button>
          }
          {props.shares > 0 &&
            <button id='sell_button' className='button-37' disabled={!Number.isFinite(props.price)} onClick={sellStock}>Sell</button>
          }
        </div>
        <div className="row_intro" >
            <h1><button type="button" className="stock-chart-button" onClick={() => OnSetOnStockRowClick(props.name)}>{props.name}</button></h1>
            <p>{props.shares && 
              (props.shares + " Shares")
            }</p>
        </div>
        <div className="row_chart">
            <img src={StockSVG} height={16}/>
        </div>
        <div className="row_numbers">
            <p className="row_price">{Number.isFinite(props.price) ? `${props.price.toFixed(2)}` : 'Unavailable'}</p>
            <p className="row_percentage" style={{ color: isPositive ? '#5AC53B' : 'red' }}> {Number.isFinite(props.price) && Number.isFinite(percentage) ? `${percentage.toFixed(2)}%` : '—'}</p>
        </div>
    </div>
  )
}

export default StatsRow